package com.cellbound.game;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URLDecoder;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Enumeration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * AULA EN VIVO por la red Wi-Fi del aula (v2.12), sin internet ni servidores externos.
 * - Profesor: un servidor HTTP mínimo (puerto 47123) que recibe los "latidos" de los estudiantes, y un
 *   respondedor UDP (47124) para que las apps de los estudiantes encuentren el aula solas.
 * - Estudiante: busca el aula (difusión UDP) y envía latidos (HTTP POST) en segundo plano.
 * Solo usa java.net (se puede probar fuera de Android). El juego decide qué datos van en cada latido.
 */
public class LanServer {
    public static final int PORT = 47123, FIND_PORT = 47124;
    private static final int MAX_BODY = 4096, MAX_CLIENTS = 200;

    // ---------- Profesor ----------
    private volatile ServerSocket server;
    private volatile DatagramSocket udp;
    private volatile String info = "{}";
    private volatile String cid = "";
    private final Map<String, String> beats = new ConcurrentHashMap<>();
    private final Map<String, Long> beatTime = new ConcurrentHashMap<>();
    private final ExecutorService pool = Executors.newFixedThreadPool(4);

    public synchronized String serve(int port, String infoJson, String classId) {
        info = infoJson == null ? "{}" : infoJson;
        cid = classId == null ? "" : classId;
        if (server != null && !server.isClosed()) return status(port, null);
        try {
            final ServerSocket ss = new ServerSocket();
            ss.setReuseAddress(true);
            ss.bind(new InetSocketAddress(port));
            server = ss;
            Thread t = new Thread(new Runnable() { public void run() { acceptLoop(ss); } }, "aula-http");
            t.setDaemon(true); t.start();
        } catch (Exception e) {
            return status(port, "No se pudo abrir el puerto " + port + ": " + e.getMessage());
        }
        try {
            final DatagramSocket ds = new DatagramSocket(null);
            ds.setReuseAddress(true); ds.setBroadcast(true);
            ds.bind(new InetSocketAddress(FIND_PORT));
            udp = ds;
            Thread t = new Thread(new Runnable() { public void run() { findResponder(ds); } }, "aula-udp");
            t.setDaemon(true); t.start();
        } catch (Exception e) { /* la búsqueda automática no estará disponible; la dirección escrita sigue funcionando */ }
        return status(port, null);
    }

    public synchronized void stop() {
        try { if (server != null) server.close(); } catch (Exception e) { }
        try { if (udp != null) udp.close(); } catch (Exception e) { }
        server = null; udp = null;
    }

    public boolean serving() { return server != null && !server.isClosed(); }

    private String status(int port, String err) {
        StringBuilder sb = new StringBuilder("{\"ok\":").append(err == null).append(",\"port\":").append(port).append(",\"ips\":[");
        List<String> ips = localIps();
        for (int i = 0; i < ips.size(); i++) { if (i > 0) sb.append(','); sb.append('"').append(ips.get(i)).append('"'); }
        sb.append(']');
        if (err != null) sb.append(",\"err\":\"").append(esc(err)).append('"');
        return sb.append('}').toString();
    }

    /** Latidos recibidos: [{"k":clave,"b":cuerpo,"age":ms desde que llegó}] */
    public String beatsJson() {
        long now = System.currentTimeMillis();
        StringBuilder sb = new StringBuilder("[");
        boolean first = true;
        for (Map.Entry<String, String> e : beats.entrySet()) {
            Long t = beatTime.get(e.getKey());
            if (!first) sb.append(',');
            first = false;
            sb.append("{\"k\":\"").append(esc(e.getKey())).append("\",\"age\":").append(t == null ? 0 : now - t)
              .append(",\"b\":\"").append(esc(e.getValue())).append("\"}");
        }
        return sb.append(']').toString();
    }

    private void acceptLoop(ServerSocket ss) {
        while (!ss.isClosed()) {
            try {
                final Socket s = ss.accept();
                s.setSoTimeout(4000);
                pool.execute(new Runnable() { public void run() { handle(s); } });
            } catch (Exception e) { if (ss.isClosed()) return; }
        }
    }

    private void handle(Socket s) {
        try {
            InputStream in = s.getInputStream();
            String head = readHead(in);
            if (head == null) { s.close(); return; }
            String[] lines = head.split("\r\n");
            String[] req = lines[0].split(" ");
            String method = req.length > 0 ? req[0] : "", target = req.length > 1 ? req[1] : "/";
            int len = 0;
            for (String l : lines) { int c = l.indexOf(':'); if (c > 0 && l.substring(0, c).trim().equalsIgnoreCase("content-length")) { try { len = Integer.parseInt(l.substring(c + 1).trim()); } catch (Exception e) { } } }
            String path = target, query = "";
            int q = target.indexOf('?'); if (q >= 0) { path = target.substring(0, q); query = target.substring(q + 1); }
            if ("OPTIONS".equals(method)) { reply(s, 204, ""); return; }
            if ("GET".equals(method) && path.equals("/cellbound")) { reply(s, 200, info); return; }
            if ("POST".equals(method) && path.equals("/latido")) {
                if (len <= 0 || len > MAX_BODY) { reply(s, 413, "{\"ok\":false}"); return; }
                byte[] body = new byte[len]; int got = 0;
                while (got < len) { int r = in.read(body, got, len - got); if (r < 0) break; got += r; }
                String key = param(query, "k");
                if (key.length() == 0 || key.length() > 80) { reply(s, 400, "{\"ok\":false}"); return; }
                if (!beats.containsKey(key) && beats.size() >= MAX_CLIENTS) { reply(s, 429, "{\"ok\":false}"); return; }
                beats.put(key, new String(body, 0, got, "UTF-8"));
                beatTime.put(key, System.currentTimeMillis());
                reply(s, 200, "{\"ok\":true,\"info\":" + info + "}");
                return;
            }
            reply(s, 404, "{\"ok\":false}");
        } catch (Exception e) {
            try { s.close(); } catch (Exception e2) { }
        }
    }

    private static String readHead(InputStream in) throws Exception {
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        int prev3 = 0, prev2 = 0, prev1 = 0, c;
        while ((c = in.read()) >= 0) {
            b.write(c);
            if (prev3 == '\r' && prev2 == '\n' && prev1 == '\r' && c == '\n') break;
            prev3 = prev2; prev2 = prev1; prev1 = c;
            if (b.size() > 8192) return null;
        }
        return b.size() == 0 ? null : b.toString("UTF-8");
    }

    private static String param(String query, String name) {
        for (String p : query.split("&")) {
            int e = p.indexOf('=');
            if (e > 0 && p.substring(0, e).equals(name)) { try { return URLDecoder.decode(p.substring(e + 1), "UTF-8"); } catch (Exception x) { return ""; } }
        }
        return "";
    }

    private static void reply(Socket s, int code, String body) throws Exception {
        byte[] b = body.getBytes("UTF-8");
        String msg = code == 200 ? "OK" : code == 204 ? "No Content" : "Error";
        String h = "HTTP/1.1 " + code + " " + msg + "\r\n"
                + "Access-Control-Allow-Origin: *\r\nAccess-Control-Allow-Methods: GET, POST, OPTIONS\r\nAccess-Control-Allow-Headers: Content-Type\r\n"
                + "Access-Control-Allow-Private-Network: true\r\nContent-Type: application/json; charset=utf-8\r\nCache-Control: no-store\r\n"
                + "Content-Length: " + b.length + "\r\nConnection: close\r\n\r\n";
        OutputStream o = s.getOutputStream();
        o.write(h.getBytes("UTF-8")); o.write(b); o.flush();
        s.close();
    }

    private void findResponder(DatagramSocket ds) {
        byte[] buf = new byte[512];
        while (!ds.isClosed()) {
            try {
                DatagramPacket p = new DatagramPacket(buf, buf.length);
                ds.receive(p);
                String m = new String(p.getData(), 0, p.getLength(), "UTF-8");
                if (!m.startsWith("CELLBOUND?")) continue;
                String want = m.substring(10).trim();
                if (want.length() > 0 && cid.length() > 0 && !want.equals(cid)) continue; // otra clase
                byte[] r = ("CELLBOUND!" + PORT + "|" + cid + "|" + info).getBytes("UTF-8");
                ds.send(new DatagramPacket(r, r.length, p.getAddress(), p.getPort()));
            } catch (Exception e) { if (ds.isClosed()) return; }
        }
    }

    // ---------- Estudiante ----------
    private final Map<String, String> found = new ConcurrentHashMap<>();
    private final Map<String, Long> foundTime = new ConcurrentHashMap<>();
    private volatile String sendState = "{\"ok\":false,\"at\":0}";
    private volatile boolean sending = false;

    /** Busca el aula en la red (difusión UDP). No bloquea: los resultados se leen con foundJson(). */
    public void find(final String classId) {
        Thread t = new Thread(new Runnable() { public void run() {
            DatagramSocket ds = null;
            try {
                ds = new DatagramSocket(); ds.setBroadcast(true); ds.setSoTimeout(700);
                byte[] q = ("CELLBOUND?" + (classId == null ? "" : classId)).getBytes("UTF-8");
                List<InetAddress> targets = broadcasts();
                for (int round = 0; round < 2; round++) {
                    for (InetAddress a : targets) { try { ds.send(new DatagramPacket(q, q.length, a, FIND_PORT)); } catch (Exception e) { } }
                    long end = System.currentTimeMillis() + 900;
                    while (System.currentTimeMillis() < end) {
                        try {
                            byte[] buf = new byte[1024];
                            DatagramPacket p = new DatagramPacket(buf, buf.length);
                            ds.receive(p);
                            String m = new String(p.getData(), 0, p.getLength(), "UTF-8");
                            if (!m.startsWith("CELLBOUND!")) continue;
                            String ip = p.getAddress().getHostAddress();
                            found.put(ip, m.substring(10));
                            foundTime.put(ip, System.currentTimeMillis());
                        } catch (Exception e) { break; }
                    }
                }
            } catch (Exception e) {
            } finally { if (ds != null) ds.close(); }
        } }, "aula-buscar");
        t.setDaemon(true); t.start();
    }

    /** Aulas encontradas: [{"ip":..,"r":"puerto|cid|info","age":ms}] */
    public String foundJson() {
        long now = System.currentTimeMillis();
        StringBuilder sb = new StringBuilder("[");
        boolean first = true;
        for (Map.Entry<String, String> e : found.entrySet()) {
            if (!first) sb.append(',');
            first = false;
            Long t = foundTime.get(e.getKey());
            sb.append("{\"ip\":\"").append(esc(e.getKey())).append("\",\"age\":").append(t == null ? 0 : now - t)
              .append(",\"r\":\"").append(esc(e.getValue())).append("\"}");
        }
        return sb.append(']').toString();
    }

    /** Envía un latido al aula (no bloquea; si ya hay uno en camino, se omite). */
    public void send(final String host, final int port, final String key, final String body) {
        if (sending) return;
        sending = true;
        pool.execute(new Runnable() { public void run() {
            Socket s = null;
            try {
                s = new Socket();
                s.connect(new InetSocketAddress(host, port), 2500);
                s.setSoTimeout(3000);
                byte[] b = body.getBytes("UTF-8");
                String path = "/latido?k=" + java.net.URLEncoder.encode(key, "UTF-8");
                String h = "POST " + path + " HTTP/1.1\r\nHost: " + host + ":" + port + "\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Length: " + b.length + "\r\nConnection: close\r\n\r\n";
                OutputStream o = s.getOutputStream(); o.write(h.getBytes("UTF-8")); o.write(b); o.flush();
                InputStream in = s.getInputStream();
                ByteArrayOutputStream r = new ByteArrayOutputStream(); byte[] buf = new byte[1024]; int n;
                while ((n = in.read(buf)) > 0 && r.size() < 16384) r.write(buf, 0, n);
                String resp = r.toString("UTF-8");
                boolean ok = resp.startsWith("HTTP/1.1 200") || resp.startsWith("HTTP/1.0 200");
                int bi = resp.indexOf("\r\n\r\n");
                String rb = bi >= 0 ? resp.substring(bi + 4) : "";
                sendState = "{\"ok\":" + ok + ",\"at\":" + System.currentTimeMillis() + ",\"resp\":\"" + esc(rb) + "\"}";
            } catch (Exception e) {
                sendState = "{\"ok\":false,\"at\":" + System.currentTimeMillis() + ",\"err\":\"" + esc(String.valueOf(e.getMessage())) + "\"}";
            } finally {
                try { if (s != null) s.close(); } catch (Exception e) { }
                sending = false;
            }
        } });
    }

    public String sendState() { return sendState; }

    // ---------- Red ----------
    public static List<String> localIps() {
        List<String> out = new ArrayList<>();
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InetAddress a : Collections.list(ni.getInetAddresses())) if (a instanceof Inet4Address) out.add(a.getHostAddress());
            }
        } catch (Exception e) { }
        return out;
    }

    private static List<InetAddress> broadcasts() {
        List<InetAddress> out = new ArrayList<>();
        try { out.add(InetAddress.getByName("255.255.255.255")); } catch (Exception e) { }
        try {
            Enumeration<NetworkInterface> it = NetworkInterface.getNetworkInterfaces();
            while (it.hasMoreElements()) {
                NetworkInterface ni = it.nextElement();
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InterfaceAddress ia : ni.getInterfaceAddresses()) if (ia.getBroadcast() != null) out.add(ia.getBroadcast());
            }
        } catch (Exception e) { }
        return out;
    }

    static String esc(String s) {
        if (s == null) return "";
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == '"' || c == '\\') b.append('\\').append(c);
            else if (c < 0x20) b.append(String.format("\\u%04x", (int) c));
            else b.append(c);
        }
        return b.toString();
    }
}
