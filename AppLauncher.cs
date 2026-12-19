using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Win32;

namespace GamepadFixer
{
    static class Program
    {
        private static Process daemonProcess = null;
        private static string appDir = "";
        private static TcpListener apiListener = null;
        private static bool apiRunning = false;
        private const int API_PORT = 48989;
        private static int activePort = 48989;

        private delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

        [DllImport("user32.dll")]
        [return: MarshalAs(UnmanagedType.Bool)]
        private static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);

        [DllImport("user32.dll")]
        [return: MarshalAs(UnmanagedType.Bool)]
        private static extern bool IsWindowVisible(IntPtr hWnd);

        [DllImport("user32.dll", SetLastError = true, CharSet = CharSet.Auto)]
        private static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);

        [DllImport("user32.dll", SetLastError = true, CharSet = CharSet.Auto)]
        private static extern int GetClassName(IntPtr hWnd, StringBuilder lpClassName, int nMaxCount);

        [DllImport("user32.dll", CharSet = CharSet.Auto)]
        private static extern IntPtr SendMessage(IntPtr hWnd, uint Msg, IntPtr wParam, IntPtr lParam);

        [DllImport("user32.dll", SetLastError = true, CharSet = CharSet.Auto)]
        private static extern IntPtr LoadImage(IntPtr hinst, string lpszName, uint uType, int cxDesired, int cyDesired, uint fuLoad);

        private const uint WM_SETICON = 0x0080;
        private const uint IMAGE_ICON = 1;
        private const uint LR_LOADFROMFILE = 0x00000010;
        private static IntPtr appWindowHandle = IntPtr.Zero;

        static void Log(string msg)
        {
            try
            {
                File.AppendAllText("launcher.log", string.Format("[{0}] {1}\r\n", DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss"), msg));
            }
            catch { }
        }

        static void CleanupOrphanDaemons()
        {
            try
            {
                int myPid = Process.GetCurrentProcess().Id;
                foreach (Process other in Process.GetProcessesByName("GamepadTools"))
                {
                    try
                    {
                        if (other.Id != myPid && !other.HasExited)
                        {
                            other.Kill();
                            other.WaitForExit(1000);
                        }
                    }
                    catch { }
                }
            }
            catch { }

            try
            {
                string pidFile = Path.Combine(appDir, "daemon.pid");
                if (File.Exists(pidFile))
                {
                    string pidStr = File.ReadAllText(pidFile).Trim();
                    int pid;
                    if (int.TryParse(pidStr, out pid))
                    {
                        try
                        {
                            Process p = Process.GetProcessById(pid);
                            if (!p.HasExited)
                            {
                                p.Kill();
                                p.WaitForExit(1000);
                            }
                        }
                        catch { }
                    }
                    try { File.Delete(pidFile); } catch { }
                }
            }
            catch { }

            try
            {
                string slotFile = Path.Combine(appDir, "slot_info.json");
                if (File.Exists(slotFile)) File.Delete(slotFile);
            }
            catch { }
        }

        static string FindPythonExecutable()
        {
            string localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            string[] knownPaths = new string[]
            {
                Path.Combine(localAppData, @"Programs\Python\Python314\python.exe"),
                Path.Combine(localAppData, @"Programs\Python\Python314\pythonw.exe"),
                Path.Combine(localAppData, @"Python\bin\python.exe"),
                Path.Combine(localAppData, @"Python\bin\pythonw.exe")
            };

            foreach (string p in knownPaths)
            {
                if (File.Exists(p)) return p;
            }

            string pathEnv = Environment.GetEnvironmentVariable("PATH");
            if (!string.IsNullOrEmpty(pathEnv))
            {
                foreach (string dir in pathEnv.Split(';'))
                {
                    try
                    {
                        string py = Path.Combine(dir.Trim(), "python.exe");
                        if (File.Exists(py)) return py;
                        string pw = Path.Combine(dir.Trim(), "pythonw.exe");
                        if (File.Exists(pw)) return pw;
                    }
                    catch { }
                }
            }

            return "python.exe";
        }

        static string FindBrowserExecutable()
        {
            string[] candidates = new string[]
            {
                @"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
                @"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
                @"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
                @"C:\Program Files\Google\Chrome\Application\chrome.exe"
            };

            foreach (string b in candidates)
            {
                if (File.Exists(b)) return b;
            }

            return "msedge.exe";
        }

        static void StartDaemon()
        {
            try
            {
                if (daemonProcess != null && !daemonProcess.HasExited)
                {
                    Log("Fix daemon is already active.");
                    return;
                }

                string bundledDaemon = Path.Combine(appDir, "drift_fix_daemon.exe");
                int myPid = Process.GetCurrentProcess().Id;
                ProcessStartInfo daemonInfo;

                if (File.Exists(bundledDaemon))
                {
                    Log(string.Format("Starting standalone fix daemon: {0} (linking to parent PID {1})", bundledDaemon, myPid));
                    daemonInfo = new ProcessStartInfo
                    {
                        FileName = bundledDaemon,
                        Arguments = string.Format("--parent-pid {0}", myPid),
                        WorkingDirectory = appDir,
                        CreateNoWindow = true,
                        UseShellExecute = false,
                        WindowStyle = ProcessWindowStyle.Hidden
                    };
                }
                else
                {
                    string pythonExe = FindPythonExecutable();
                    Log(string.Format("Starting background fix daemon: {0} (linking to parent PID {1})", pythonExe, myPid));
                    daemonInfo = new ProcessStartInfo
                    {
                        FileName = pythonExe,
                        Arguments = string.Format("drift_fix_daemon.py --parent-pid {0}", myPid),
                        WorkingDirectory = appDir,
                        CreateNoWindow = true,
                        UseShellExecute = false,
                        WindowStyle = ProcessWindowStyle.Hidden
                    };
                }
                daemonProcess = Process.Start(daemonInfo);
                Log(string.Format("Daemon active (PID {0})", daemonProcess.Id));
            }
            catch (Exception ex)
            {
                Log("Daemon start error: " + ex.Message);
            }
        }

        static void StopDaemon()
        {
            try
            {
                if (daemonProcess != null && !daemonProcess.HasExited)
                {
                    daemonProcess.Kill();
                    daemonProcess.WaitForExit(1000);
                    Log("Daemon killed. Virtual controller removed immediately.");
                }
                daemonProcess = null;
            }
            catch { }

            CleanupOrphanDaemons();
        }

        static void StartApiServer()
        {
            int port = API_PORT;
            for (int i = 0; i < 10; i++)
            {
                try
                {
                    apiListener = new TcpListener(IPAddress.Loopback, port);
                    apiListener.Server.ExclusiveAddressUse = true;
                    apiListener.Start();
                    activePort = port;
                    apiRunning = true;
                    Thread t = new Thread(ApiServerLoop);
                    t.IsBackground = true;
                    t.Start();
                    Log("Local API listener running on 127.0.0.1:" + activePort);
                    return;
                }
                catch (Exception ex)
                {
                    Log("Port " + port + " busy (" + ex.Message + "), trying next...");
                    port++;
                }
            }
        }

        static void StopApiServer()
        {
            apiRunning = false;
            try
            {
                if (apiListener != null)
                {
                    apiListener.Stop();
                    apiListener = null;
                }
            }
            catch { }
        }

        static void ApiServerLoop()
        {
            while (apiRunning)
            {
                try
                {
                    TcpClient client = apiListener.AcceptTcpClient();
                    ThreadPool.QueueUserWorkItem(HandleApiClient, client);
                }
                catch
                {
                    if (!apiRunning) break;
                }
            }
        }

        static void HandleApiClient(object state)
        {
            TcpClient client = state as TcpClient;
            if (client == null) return;
            try
            {
                using (client)
                using (NetworkStream stream = client.GetStream())
                {
                    byte[] buf = new byte[2048];
                    int n = stream.Read(buf, 0, buf.Length);
                    if (n <= 0) return;
                    string reqLine = Encoding.ASCII.GetString(buf, 0, n);

                    // 1. API Calls
                    if (reqLine.Contains("/api/"))
                    {
                        string json = "{\"status\":\"ok\"}";
                        if (reqLine.Contains("/api/create-virtual"))
                        {
                            StartDaemon();
                            json = "{\"status\":\"ok\",\"virtual_created\":true}";
                        }
                        else if (reqLine.Contains("/api/stop-virtual"))
                        {
                            StopDaemon();
                            json = "{\"status\":\"ok\",\"virtual_created\":false}";
                        }
                        else if (reqLine.Contains("/api/status"))
                        {
                            bool active = (daemonProcess != null && !daemonProcess.HasExited);
                            json = string.Format("{{\"status\":\"ok\",\"virtual_active\":{0}}}", active ? "true" : "false");
                        }
                        else if (reqLine.Contains("/api/fix-config"))
                        {
                            string cfgPath = Path.Combine(appDir, "fix_config.json");
                            string defaultCfg = "{\"anti_drift\":true,\"anti_stutter\":true,\"anti_crosstalk\":true,\"strict_crosstalk_lock\":false,\"jitter_filter\":true,\"anti_snapback\":true,\"response_curve\":true}";
                            if (reqLine.StartsWith("POST "))
                            {
                                try
                                {
                                    int hdrEnd = reqLine.IndexOf("\r\n\r\n");
                                    string body = hdrEnd >= 0 ? reqLine.Substring(hdrEnd + 4).Trim() : "";
                                    if (string.IsNullOrEmpty(body) && stream.DataAvailable)
                                    {
                                        byte[] extra = new byte[2048];
                                        int en = stream.Read(extra, 0, extra.Length);
                                        if (en > 0) body = Encoding.UTF8.GetString(extra, 0, en).Trim();
                                    }
                                    if (!string.IsNullOrEmpty(body) && body.StartsWith("{"))
                                    {
                                        File.WriteAllText(cfgPath, body, new UTF8Encoding(false));
                                        json = "{\"status\":\"ok\",\"saved\":true}";
                                    }
                                    else
                                    {
                                        json = "{\"status\":\"error\",\"message\":\"Empty or invalid JSON\"}";
                                    }
                                }
                                catch (Exception ex)
                                {
                                    string safeMsg = ex.Message.Replace("\"", "\\\"").Replace("\r", "").Replace("\n", " ");
                                    json = string.Format("{{\"status\":\"error\",\"message\":\"{0}\"}}", safeMsg);
                                }
                            }
                            else
                            {
                                json = File.Exists(cfgPath) ? File.ReadAllText(cfgPath, Encoding.UTF8) : defaultCfg;
                            }
                        }
                        else if (reqLine.Contains("/api/slot-blocker/"))
                        {
                            try
                            {
                                string body = "";
                                int hdrEnd = reqLine.IndexOf("\r\n\r\n");
                                if (hdrEnd >= 0) body = reqLine.Substring(hdrEnd + 4).Trim();
                                if (reqLine.StartsWith("POST ") && string.IsNullOrEmpty(body) && stream.DataAvailable)
                                {
                                    byte[] extra = new byte[2048];
                                    int en = stream.Read(extra, 0, extra.Length);
                                    if (en > 0) body = Encoding.UTF8.GetString(extra, 0, en).Trim();
                                }

                                var jss = new JavaScriptSerializer();
                                var games = LoadBlockedGames();
                                var dinputAvail = new Dictionary<string, bool> {
                                    { "x64", HasDevreorderDll("x64") },
                                    { "x86", HasDevreorderDll("x86") }
                                };

                                if (reqLine.Contains("/api/slot-blocker/list"))
                                {
                                    json = jss.Serialize(new { status = "ok", games = games, dinputAvailable = dinputAvail });
                                }
                                else if (reqLine.Contains("/api/slot-blocker/add"))
                                {
                                    string selectedExe = PickExeFileDialog();
                                    if (string.IsNullOrEmpty(selectedExe))
                                    {
                                        json = jss.Serialize(new { status = "cancelled", games = games, dinputAvailable = dinputAvail });
                                    }
                                    else
                                    {
                                        string dirPath = Path.GetDirectoryName(selectedExe);
                                        string name = Path.GetFileNameWithoutExtension(selectedExe);
                                        string arch = DetectExeArch(selectedExe);
                                        CopyWrapperDlls(dirPath, arch);

                                        var existing = games.Find(g => string.Equals((string)g["exePath"], selectedExe, StringComparison.OrdinalIgnoreCase));
                                        if (existing != null)
                                        {
                                            existing["arch"] = arch;
                                            existing["enabled"] = true;
                                            if (existing.ContainsKey("blockDirectInput") && Convert.ToBoolean(existing["blockDirectInput"]) && HasDevreorderDll(arch))
                                            {
                                                CopyDirectInputBlocker(dirPath, arch);
                                            }
                                        }
                                        else
                                        {
                                            bool defaultDi = HasDevreorderDll(arch);
                                            if (defaultDi)
                                            {
                                                CopyDirectInputBlocker(dirPath, arch);
                                            }
                                            var entry = new Dictionary<string, object>();
                                            entry["id"] = Guid.NewGuid().ToString("N");
                                            entry["name"] = name;
                                            entry["exePath"] = selectedExe;
                                            entry["dirPath"] = dirPath;
                                            entry["arch"] = arch;
                                            entry["enabled"] = true;
                                            entry["blockDirectInput"] = defaultDi;
                                            games.Add(entry);
                                        }
                                        SaveBlockedGames(games);
                                        json = jss.Serialize(new { status = "ok", games = games, dinputAvailable = dinputAvail });
                                    }
                                }
                                else if (reqLine.Contains("/api/slot-blocker/toggle-dinput"))
                                {
                                    var reqObj = jss.Deserialize<Dictionary<string, object>>(body);
                                    string id = reqObj != null && reqObj.ContainsKey("id") ? Convert.ToString(reqObj["id"]) : "";
                                    bool blockDi = reqObj != null && reqObj.ContainsKey("blockDirectInput") && Convert.ToBoolean(reqObj["blockDirectInput"]);
                                    var entry = games.Find(g => Convert.ToString(g["id"]) == id);
                                    if (entry != null)
                                    {
                                        string dirPath = Convert.ToString(entry["dirPath"]);
                                        string arch = Convert.ToString(entry["arch"]);
                                        bool enabled = entry.ContainsKey("enabled") && Convert.ToBoolean(entry["enabled"]);
                                        if (blockDi)
                                        {
                                            if (!HasDevreorderDll(arch))
                                            {
                                                json = jss.Serialize(new { status = "error", message = "Missing Devreorder dinput8.dll in slot_blocker\\" + arch, games = games, dinputAvailable = dinputAvail });
                                            }
                                            else
                                            {
                                                if (enabled) CopyDirectInputBlocker(dirPath, arch);
                                                entry["blockDirectInput"] = true;
                                                SaveBlockedGames(games);
                                                json = jss.Serialize(new { status = "ok", games = games, dinputAvailable = dinputAvail });
                                            }
                                        }
                                        else
                                        {
                                            RemoveDirectInputBlocker(dirPath);
                                            entry["blockDirectInput"] = false;
                                            SaveBlockedGames(games);
                                            json = jss.Serialize(new { status = "ok", games = games, dinputAvailable = dinputAvail });
                                        }
                                    }
                                    else
                                    {
                                        json = jss.Serialize(new { status = "ok", games = games, dinputAvailable = dinputAvail });
                                    }
                                }
                                else if (reqLine.Contains("/api/slot-blocker/toggle"))
                                {
                                    var reqObj = jss.Deserialize<Dictionary<string, object>>(body);
                                    string id = reqObj != null && reqObj.ContainsKey("id") ? Convert.ToString(reqObj["id"]) : "";
                                    bool enabled = reqObj != null && reqObj.ContainsKey("enabled") && Convert.ToBoolean(reqObj["enabled"]);
                                    var entry = games.Find(g => Convert.ToString(g["id"]) == id);
                                    if (entry != null)
                                    {
                                        string dirPath = Convert.ToString(entry["dirPath"]);
                                        string arch = Convert.ToString(entry["arch"]);
                                        bool blockDi = entry.ContainsKey("blockDirectInput") && Convert.ToBoolean(entry["blockDirectInput"]);
                                        if (enabled)
                                        {
                                            CopyWrapperDlls(dirPath, arch);
                                            if (blockDi && HasDevreorderDll(arch)) CopyDirectInputBlocker(dirPath, arch);
                                        }
                                        else
                                        {
                                            RemoveWrapperDlls(dirPath);
                                            RemoveDirectInputBlocker(dirPath);
                                        }
                                        entry["enabled"] = enabled;
                                        SaveBlockedGames(games);
                                    }
                                    json = jss.Serialize(new { status = "ok", games = games, dinputAvailable = dinputAvail });
                                }
                                else if (reqLine.Contains("/api/slot-blocker/remove"))
                                {
                                    var reqObj = jss.Deserialize<Dictionary<string, object>>(body);
                                    string id = reqObj != null && reqObj.ContainsKey("id") ? Convert.ToString(reqObj["id"]) : "";
                                    var entry = games.Find(g => Convert.ToString(g["id"]) == id);
                                    if (entry != null)
                                    {
                                        string dirPath = Convert.ToString(entry["dirPath"]);
                                        RemoveWrapperDlls(dirPath);
                                        RemoveDirectInputBlocker(dirPath);
                                        games.Remove(entry);
                                        SaveBlockedGames(games);
                                    }
                                    json = jss.Serialize(new { status = "ok", games = games, dinputAvailable = dinputAvail });
                                }
                            }
                            catch (Exception ex)
                            {
                                string safeMsg = ex.Message.Replace("\"", "\\\"").Replace("\r", "").Replace("\n", " ");
                                json = string.Format("{{\"status\":\"error\",\"message\":\"{0}\"}}", safeMsg);
                            }
                        }
                        else if (reqLine.Contains("/api/sync-db"))
                        {
                            try
                            {
                                string remoteUrl = "https://raw.githubusercontent.com/zexexwashere/Gamepad-Tools/main/game-controls-db.json";
                                using (var wc = new System.Net.WebClient())
                                {
                                    wc.Headers.Add("User-Agent", "GamepadTools/1.0");
                                    System.Net.ServicePointManager.SecurityProtocol = (System.Net.SecurityProtocolType)3072;
                                    string jsonText = wc.DownloadString(remoteUrl);
                                    if (!string.IsNullOrEmpty(jsonText) && jsonText.Contains("games"))
                                    {
                                        string dbFilePath = Path.Combine(appDir, "game-controls-db.json");
                                        File.WriteAllText(dbFilePath, jsonText, Encoding.UTF8);
                                        json = "{\"status\":\"ok\",\"file_written\":true}";
                                    }
                                    else
                                    {
                                        json = "{\"status\":\"error\",\"message\":\"Invalid JSON downloaded\"}";
                                    }
                                }
                            }
                            catch (Exception ex)
                            {
                                string safeMsg = ex.Message.Replace("\"", "\\\"").Replace("\r", "").Replace("\n", " ");
                                json = string.Format("{{\"status\":\"error\",\"message\":\"{0}\"}}", safeMsg);
                            }
                        }

                        byte[] jsonBytes = Encoding.UTF8.GetBytes(json);
                        string headers = "HTTP/1.1 200 OK\r\n" +
                                         "Content-Type: application/json; charset=utf-8\r\n" +
                                         "Access-Control-Allow-Origin: *\r\n" +
                                         "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n" +
                                         "Access-Control-Allow-Headers: Content-Type\r\n" +
                                         "Content-Length: " + jsonBytes.Length + "\r\n" +
                                         "Connection: close\r\n\r\n";

                        byte[] headerBytes = Encoding.ASCII.GetBytes(headers);
                        stream.Write(headerBytes, 0, headerBytes.Length);
                        stream.Write(jsonBytes, 0, jsonBytes.Length);
                        stream.Flush();
                        return;
                    }

                    // 2. Static File Server (HTML, CSS, JS, PNG, ICO, SVG, JSON)
                    string[] parts = reqLine.Split(' ');
                    string rawPath = (parts.Length > 1) ? parts[1].Split('?')[0].TrimStart('/') : "";
                    if (string.IsNullOrEmpty(rawPath)) rawPath = "index.html";

                    string localFile = Path.Combine(appDir, rawPath.Replace('/', Path.DirectorySeparatorChar));
                    if (File.Exists(localFile))
                    {
                        byte[] fileBytes = File.ReadAllBytes(localFile);
                        string ext = Path.GetExtension(localFile).ToLowerInvariant();
                        string mime = "text/plain";
                        if (ext == ".html" || ext == ".htm") mime = "text/html; charset=utf-8";
                        else if (ext == ".css") mime = "text/css; charset=utf-8";
                        else if (ext == ".js") mime = "application/javascript; charset=utf-8";
                        else if (ext == ".png") mime = "image/png";
                        else if (ext == ".ico") mime = "image/x-icon";
                        else if (ext == ".svg") mime = "image/svg+xml";
                        else if (ext == ".json") mime = "application/json";

                        string headers = "HTTP/1.1 200 OK\r\n" +
                                         "Content-Type: " + mime + "\r\n" +
                                         "Cache-Control: no-cache, no-store, must-revalidate\r\n" +
                                         "Pragma: no-cache\r\n" +
                                         "Expires: 0\r\n" +
                                         "Content-Length: " + fileBytes.Length + "\r\n" +
                                         "Access-Control-Allow-Origin: *\r\n" +
                                         "Connection: close\r\n\r\n";
                        byte[] headerBytes = Encoding.ASCII.GetBytes(headers);
                        stream.Write(headerBytes, 0, headerBytes.Length);
                        stream.Write(fileBytes, 0, fileBytes.Length);
                        stream.Flush();
                        return;
                    }
                }
            }
            catch { }
        }

        static void ApplyAppIcon(IntPtr hWnd)
        {
            try
            {
                string icoPath = Path.Combine(appDir, @"assets\icons\app.ico");
                if (!File.Exists(icoPath)) icoPath = Path.Combine(appDir, "app.ico");
                if (File.Exists(icoPath))
                {
                    IntPtr hIconBig = LoadImage(IntPtr.Zero, icoPath, IMAGE_ICON, 32, 32, LR_LOADFROMFILE);
                    IntPtr hIconSmall = LoadImage(IntPtr.Zero, icoPath, IMAGE_ICON, 16, 16, LR_LOADFROMFILE);
                    if (hIconBig != IntPtr.Zero) SendMessage(hWnd, WM_SETICON, (IntPtr)1, hIconBig);
                    if (hIconSmall != IntPtr.Zero) SendMessage(hWnd, WM_SETICON, (IntPtr)0, hIconSmall);
                }
            }
            catch { }
        }

        static string DetectExeArch(string exePath)
        {
            try
            {
                using (var fs = new FileStream(exePath, FileMode.Open, FileAccess.Read, FileShare.ReadWrite))
                using (var br = new BinaryReader(fs))
                {
                    if (fs.Length < 0x40) return "x64";
                    fs.Seek(0x3C, SeekOrigin.Begin);
                    int peOffset = br.ReadInt32();
                    if (peOffset <= 0 || peOffset + 6 >= fs.Length) return "x64";
                    fs.Seek(peOffset + 4, SeekOrigin.Begin);
                    ushort machine = br.ReadUInt16();
                    if (machine == 0x014C) return "x86";
                    return "x64";
                }
            }
            catch
            {
                return "x64";
            }
        }

        static readonly string[] WrapperDllNames = new[] { "xinput1_3.dll", "xinput1_4.dll", "xinput9_1_0.dll" };

        static void CopyWrapperDlls(string targetDir, string arch)
        {
            string srcDir = Path.Combine(appDir, "slot_blocker", arch == "x86" ? "x86" : "x64");
            foreach (string dll in WrapperDllNames)
            {
                string src = Path.Combine(srcDir, dll);
                string dst = Path.Combine(targetDir, dll);
                if (File.Exists(src))
                {
                    File.Copy(src, dst, true);
                }
            }
        }

        static bool HasDevreorderDll(string arch)
        {
            try
            {
                string p = Path.Combine(appDir, "slot_blocker", arch == "x86" ? "x86" : "x64", "dinput8.dll");
                return File.Exists(p) && new FileInfo(p).Length >= 16384;
            }
            catch { return false; }
        }

        static void CopyDirectInputBlocker(string targetDir, string arch)
        {
            string srcDir = Path.Combine(appDir, "slot_blocker", arch == "x86" ? "x86" : "x64");
            string srcDll = Path.Combine(srcDir, "dinput8.dll");
            string dstDll = Path.Combine(targetDir, "dinput8.dll");
            if (File.Exists(srcDll)) File.Copy(srcDll, dstDll, true);

            string srcHid = Path.Combine(srcDir, "hid.dll");
            string dstHid = Path.Combine(targetDir, "hid.dll");
            if (File.Exists(srcHid)) File.Copy(srcHid, dstHid, true);

            string srcIni = Path.Combine(srcDir, "devreorder.ini");
            string dstIni = Path.Combine(targetDir, "devreorder.ini");
            if (File.Exists(srcIni))
            {
                File.Copy(srcIni, dstIni, true);
            }
            else
            {
                var hiddenNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
                {
                    "Controller (Xbox360 For Windows)",
                    "Controller (XBOX 360 For Windows)",
                    "Controller (Xbox One For Windows)",
                    "Xbox Controller",
                    "Bluetooth LE XINPUT compatible input device",
                    "Bluetooth XINPUT Compatible Device",
                    "Wireless Controller",
                    "DualSense Wireless Controller",
                    "Pro Controller",
                    "8BitDo Ultimate Wireless Controller",
                    "Controller (Gamepad F310)",
                    "Logitech Dual Action",
                    "Generic USB Joystick",
                    "USB Gamepad"
                };

                string oemPath = @"SYSTEM\CurrentControlSet\Control\MediaProperties\PrivateProperties\Joystick\OEM";
                foreach (RegistryKey hive in new[] { Registry.CurrentUser, Registry.LocalMachine })
                {
                    try
                    {
                        using (RegistryKey oemRoot = hive.OpenSubKey(oemPath, false))
                        {
                            if (oemRoot == null) continue;
                            foreach (string subName in oemRoot.GetSubKeyNames())
                            {
                                try
                                {
                                    using (RegistryKey sub = oemRoot.OpenSubKey(subName, false))
                                    {
                                        if (sub == null) continue;
                                        object val = sub.GetValue("OEMName");
                                        if (val != null)
                                        {
                                            string s = val.ToString().Trim();
                                            if (!string.IsNullOrEmpty(s)) hiddenNames.Add(s);
                                        }
                                    }
                                }
                                catch { }
                            }
                        }
                    }
                    catch { }
                }

                StringBuilder sb = new StringBuilder();
                sb.AppendLine("[hidden]");
                foreach (string name in hiddenNames)
                {
                    sb.AppendLine(name);
                }
                File.WriteAllText(dstIni, sb.ToString(), new UTF8Encoding(false));
            }
        }

        static void RemoveDirectInputBlocker(string targetDir)
        {
            try
            {
                string dstDll = Path.Combine(targetDir, "dinput8.dll");
                if (File.Exists(dstDll)) File.Delete(dstDll);
            }
            catch { }
            try
            {
                string dstHid = Path.Combine(targetDir, "hid.dll");
                if (File.Exists(dstHid) && new FileInfo(dstHid).Length < 16384) File.Delete(dstHid);
            }
            catch { }
            try
            {
                string dstIni = Path.Combine(targetDir, "devreorder.ini");
                if (File.Exists(dstIni)) File.Delete(dstIni);
            }
            catch { }
        }

        static void RemoveWrapperDlls(string targetDir)
        {
            foreach (string dll in WrapperDllNames)
            {
                string dst = Path.Combine(targetDir, dll);
                if (File.Exists(dst))
                {
                    try
                    {
                        var fi = new FileInfo(dst);
                        if (fi.Length < 16384)
                        {
                            File.Delete(dst);
                        }
                    }
                    catch { }
                }
            }
        }

        static List<Dictionary<string, object>> LoadBlockedGames()
        {
            string dbPath = Path.Combine(appDir, "blocked_games.json");
            if (!File.Exists(dbPath)) return new List<Dictionary<string, object>>();
            try
            {
                string txt = File.ReadAllText(dbPath, Encoding.UTF8);
                var jss = new JavaScriptSerializer();
                var list = jss.Deserialize<List<Dictionary<string, object>>>(txt);
                return list ?? new List<Dictionary<string, object>>();
            }
            catch
            {
                return new List<Dictionary<string, object>>();
            }
        }

        static void SaveBlockedGames(List<Dictionary<string, object>> games)
        {
            string dbPath = Path.Combine(appDir, "blocked_games.json");
            var jss = new JavaScriptSerializer();
            File.WriteAllText(dbPath, jss.Serialize(games), Encoding.UTF8);
        }

        static string PickExeFileDialog()
        {
            string result = null;
            var t = new Thread(() =>
            {
                try
                {
                    Application.EnableVisualStyles();
                    using (var owner = new Form())
                    {
                        owner.TopMost = true;
                        owner.StartPosition = FormStartPosition.Manual;
                        owner.Location = new System.Drawing.Point(-2000, -2000);
                        owner.Size = new System.Drawing.Size(1, 1);
                        owner.Show();
                        owner.Activate();
                        using (var dlg = new OpenFileDialog())
                        {
                            dlg.Title = "Select Game Executable (.exe)";
                            dlg.Filter = "Game Executables (*.exe)|*.exe|All Files (*.*)|*.*";
                            dlg.CheckFileExists = true;
                            if (dlg.ShowDialog(owner) == DialogResult.OK)
                            {
                                result = dlg.FileName;
                            }
                        }
                    }
                }
                catch (Exception ex)
                {
                    Log("File dialog error: " + ex.Message);
                }
            });
            t.SetApartmentState(ApartmentState.STA);
            t.Start();
            t.Join();
            return result;
        }

        static bool IsAppWindowVisible()
        {
            bool found = false;
            EnumWindows((hWnd, lParam) =>
            {
                if (IsWindowVisible(hWnd))
                {
                    StringBuilder sb = new StringBuilder(256);
                    GetWindowText(hWnd, sb, 256);
                    string title = sb.ToString();
                    // Match our exact app title "Gamepad Tools" or initial loading URL
                    if (title.IndexOf("Gamepad Tools", StringComparison.OrdinalIgnoreCase) >= 0 ||
                        title.IndexOf("127.0.0.1", StringComparison.OrdinalIgnoreCase) >= 0 ||
                        title.IndexOf("index.html", StringComparison.OrdinalIgnoreCase) >= 0)
                    {
                        StringBuilder classSb = new StringBuilder(256);
                        GetClassName(hWnd, classSb, 256);
                        string cls = classSb.ToString();
                        if (cls.IndexOf("Chrome_WidgetWin", StringComparison.OrdinalIgnoreCase) >= 0 ||
                            cls.IndexOf("ApplicationFrameWindow", StringComparison.OrdinalIgnoreCase) >= 0)
                        {
                            appWindowHandle = hWnd;
                            found = true;
                            return false;
                        }
                    }
                }
                return true;
            }, IntPtr.Zero);

            return found;
        }

        static void CleanupOrphanBrowsers()
        {
            try
            {
                Process[] procs = Process.GetProcessesByName("msedge");
                foreach (Process p in procs)
                {
                    try
                    {
                        if (p.MainWindowTitle.IndexOf("Gamepad Tools", StringComparison.OrdinalIgnoreCase) >= 0 ||
                            p.MainWindowTitle.IndexOf("127.0.0.1", StringComparison.OrdinalIgnoreCase) >= 0)
                        {
                            p.Kill();
                            p.WaitForExit(500);
                        }
                    }
                    catch { }
                }
            }
            catch { }
        }

        [STAThread]
        static void Main()
        {
            try
            {
                appDir = AppDomain.CurrentDomain.BaseDirectory;
                Directory.SetCurrentDirectory(appDir);

                // Hook process exit to guarantee virtual controller is removed on any termination
                AppDomain.CurrentDomain.ProcessExit += (s, e) => { StopDaemon(); StopApiServer(); };

                // 1. Clean up any leftover orphan daemons and previous app browser instances before starting
                Log("1. Cleaning daemons");
                CleanupOrphanDaemons();
                Log("2. Cleaning browsers");
                CleanupOrphanBrowsers();
                Log("3. Gamepad Tools launched.");

                // 2. Start local API server for on-demand virtual controller creation
                Log("4. Starting API server...");
                StartApiServer();
                Log("5. API server started on port " + activePort);

                // 3. Launch the native window served locally via HTTP for full PWA manifest & high-DPI icon support
                string appUrl = string.Format("http://127.0.0.1:{0}/index.html", activePort);
                string browserExe = FindBrowserExecutable();
                Log("6. Browser exe: " + browserExe);
                string profileDir = Path.Combine(Path.GetTempPath(), "GamepadToolsProfile");

            // Clear old profile cache so high-res icon and clean settings load fresh
            try
            {
                if (Directory.Exists(profileDir))
                {
                    string faviconsFile = Path.Combine(profileDir, @"Default\Favicons");
                    if (File.Exists(faviconsFile)) File.Delete(faviconsFile);
                    string faviconsJournal = Path.Combine(profileDir, @"Default\Favicons-journal");
                    if (File.Exists(faviconsJournal)) File.Delete(faviconsJournal);
                    string hubAppsFile = Path.Combine(profileDir, @"Default\HubApps Icons");
                    if (File.Exists(hubAppsFile)) File.Delete(hubAppsFile);
                    string webApps = Path.Combine(profileDir, @"Default\Web Applications");
                    if (Directory.Exists(webApps)) Directory.Delete(webApps, true);
                }
            }
            catch { }

            Process browserProcess = null;
            try
            {
                ProcessStartInfo windowInfo = new ProcessStartInfo
                {
                    FileName = browserExe,
                    Arguments = string.Format("--app=\"{0}\" --user-data-dir=\"{1}\" --window-size=1200,820 --test-type --no-first-run --no-default-browser-check --disable-sync --disable-background-mode --disable-features=msFirstRunExperience,msSignInPromo,msEdgeSync,Translate", appUrl, profileDir),
                    WorkingDirectory = appDir,
                    UseShellExecute = false
                };
                browserProcess = Process.Start(windowInfo);
                if (browserProcess != null)
                {
                    Log(string.Format("Window opened (Browser PID {0}): {1}", browserProcess.Id, appUrl));
                }
            }
            catch (Exception ex)
            {
                Log("Window launch error: " + ex.Message);
            }

            // 4. Wait for window to show up (up to 15 seconds)
            bool windowEverSeen = false;
            for (int i = 0; i < 60; i++)
            {
                if (IsAppWindowVisible())
                {
                    windowEverSeen = true;
                    break;
                }
                Thread.Sleep(250);
            }

            if (windowEverSeen && appWindowHandle != IntPtr.Zero)
            {
                ApplyAppIcon(appWindowHandle);
            }

            Log("AppWindow active and monitored. EverSeen=" + windowEverSeen);

            // 5. Active monitoring loop:
            // Checks BOTH process exit and window visibility!
            // When user clicks the 'X' button or closes window, terminates cleanly!
            int windowNotSeenCount = 0;
            while (true)
            {
                Thread.Sleep(300);

                bool isVisible = IsAppWindowVisible();
                if (isVisible)
                {
                    windowEverSeen = true;
                    windowNotSeenCount = 0;
                }
                else if (windowEverSeen)
                {
                    windowNotSeenCount++;
                    // Require 3 consecutive checks (~1 sec) where window is closed
                    if (windowNotSeenCount >= 3)
                    {
                        Log("AppWindow closed (X clicked). Terminating immediately.");
                        break;
                    }
                }
                else
                {
                    // Window was never seen yet; only abort if browser process actually died and no window appeared
                    if (browserProcess != null && browserProcess.HasExited)
                    {
                        windowNotSeenCount++;
                        if (windowNotSeenCount >= 15)
                        {
                            Log("Browser process exited before window could be seen. Aborting.");
                            break;
                        }
                    }
                }
            }

            // Ensure browser is completely stopped
            try
            {
                if (browserProcess != null && !browserProcess.HasExited)
                {
                    browserProcess.Kill();
                }
            }
            catch { }

            // 6. Complete shutdown & cleanup: remove virtual controller and API listener immediately
            StopDaemon();
            StopApiServer();
            Log("Gamepad Tools shutdown complete. Windows returned to real controller only.");
        }
        catch (Exception ex)
        {
            try { File.WriteAllText("crash.log", ex.ToString()); } catch { }
            try { Log("CRASH: " + ex.ToString()); } catch { }
        }
    }
    }
}
