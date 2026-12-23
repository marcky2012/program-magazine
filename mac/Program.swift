// Aplicația de Mac: o fereastră care deschide programul și fișa de evaluare.
import Cocoa
import WebKit

let acasa = "https://marcky2012.github.io/program-magazine/"

final class Aplicatie: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    var fereastra: NSWindow!
    var web: WKWebView!
    var legatura: String?
    var salvate: [ObjectIdentifier: URL] = [:]
    let proba = ProcessInfo.processInfo.environment["PROGRAM_PROBA"]

    func applicationDidFinishLaunching(_ n: Notification) {
        meniu()
        let c = WKWebViewConfiguration()
        c.applicationNameForUserAgent = "ProgramMagazineMac/1.0"
        web = WKWebView(frame: .zero, configuration: c)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = true
        fereastra = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1240, height: 820),
                             styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        fereastra.title = "Program magazine"
        fereastra.minSize = NSSize(width: 380, height: 520)
        fereastra.isReleasedWhenClosed = false
        fereastra.contentView = web
        fereastra.center()
        fereastra.setFrameAutosaveName("Program")
        fereastra.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        deschide()
    }

    func deschide() {
        let k = legatura.map { "#k=" + $0 } ?? ""
        web.load(URLRequest(url: URL(string: acasa + k)!))
    }

    // program-magazine://conectare#k=… vine de pe site și conectează aplicația la linkul persoanei.
    func application(_ a: NSApplication, open urls: [URL]) {
        guard let f = urls.first?.fragment, f.hasPrefix("k=") else { return }
        let k = String(f.dropFirst(2))
        guard k.range(of: "^[A-Za-z0-9_-]{20,64}$", options: .regularExpression) != nil else { return }
        legatura = k
        if web != nil { deschide(); fereastra.makeKeyAndOrderFront(nil) }
    }

    func applicationShouldHandleReopen(_ a: NSApplication, hasVisibleWindows v: Bool) -> Bool {
        fereastra.makeKeyAndOrderFront(nil)
        return true
    }

    func meniu() {
        let bara = NSMenu()
        func grup(_ titlu: String, _ l: [(String, Selector, String)]) {
            let i = NSMenuItem(), m = NSMenu(title: titlu)
            for (t, s, k) in l { m.addItem(withTitle: t, action: s, keyEquivalent: k) }
            i.submenu = m
            bara.addItem(i)
        }
        grup("Program", [("Ascunde", #selector(NSApplication.hide(_:)), "h"), ("Închide aplicația", #selector(NSApplication.terminate(_:)), "q")])
        grup("Editare", [("Anulează", Selector(("undo:")), "z"), ("Decupează", #selector(NSText.cut(_:)), "x"), ("Copiază", #selector(NSText.copy(_:)), "c"),
                         ("Lipește", #selector(NSText.paste(_:)), "v"), ("Selectează tot", #selector(NSText.selectAll(_:)), "a")])
        grup("Vizualizare", [("Reîncarcă", #selector(reincarca), "r")])
        grup("Fereastră", [("Minimizează", #selector(NSWindow.performMiniaturize(_:)), "m"), ("Închide fereastra", #selector(NSWindow.performClose(_:)), "w")])
        NSApp.mainMenu = bara
    }

    @objc func reincarca() {
        if web.url?.host == "marcky2012.github.io" { web.reload() } else { deschide() }
    }

    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler d: @escaping (WKNavigationActionPolicy) -> Void) {
        if a.shouldPerformDownload { return d(.download) }
        guard let u = a.request.url, let s = u.scheme, s == "http" || s == "https" else { return d(.allow) }
        if u.host == "marcky2012.github.io" { return d(.allow) }
        if a.navigationType == .linkActivated { NSWorkspace.shared.open(u) }
        d(.cancel)
    }

    // Linkurile care cer o filă nouă se deschid în aceeași fereastră.
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures f: WKWindowFeatures) -> WKWebView? {
        w.load(a.request)
        return nil
    }

    func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) {
        let c = (e as NSError).code
        if c == NSURLErrorCancelled || c == 102 { return }
        w.loadHTMLString("<meta charset=utf-8><body style='font:17px -apple-system;display:grid;place-content:center;height:90vh;text-align:center'><p>Nu există conexiune la internet.</p><p><a href='\(acasa)'>Încearcă din nou</a></p>", baseURL: nil)
    }

    // PDF-urile se salvează în Descărcări, fără să înlocuiască un fișier existent.
    func webView(_ w: WKWebView, navigationAction a: WKNavigationAction, didBecome d: WKDownload) { d.delegate = self }

    func download(_ d: WKDownload, decideDestinationUsing r: URLResponse, suggestedFilename nume: String, completionHandler h: @escaping (URL?) -> Void) {
        let dosar = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask)[0]
        let baza = (nume as NSString).deletingPathExtension, ext = (nume as NSString).pathExtension
        var u = dosar.appendingPathComponent(nume), i = 2
        while FileManager.default.fileExists(atPath: u.path) {
            u = dosar.appendingPathComponent("\(baza) \(i).\(ext)")
            i += 1
        }
        salvate[ObjectIdentifier(d)] = u
        h(u)
    }

    func downloadDidFinish(_ d: WKDownload) {
        guard let u = salvate.removeValue(forKey: ObjectIdentifier(d)) else { return }
        if proba != nil { print("DESCARCAT", u.lastPathComponent); return }
        NSWorkspace.shared.activateFileViewerSelecting([u])
    }

    func download(_ d: WKDownload, didFailWithError e: Error, resumeData: Data?) {
        print("DESCARCARE ESUATA", e)
        let a = NSAlert()
        a.messageText = "Fișierul nu s-a descărcat. Încearcă din nou."
        if proba == nil { a.runModal() }
    }

    // Proba din GitHub Actions: fotografiază fereastra și descarcă un fișier făcut în pagină.
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
        guard let dosar = proba else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 5) {
            w.evaluateJavaScript("[location.href, navigator.userAgent, document.body.innerText.slice(0,300)].join('\\n')") { r, _ in print(r ?? "-") }
            w.evaluateJavaScript("{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['x'],{type:'application/pdf'}));a.download='Proba țăș.pdf';document.body.append(a);a.click()};0")
            w.takeSnapshot(with: nil) { im, _ in
                if let t = im?.tiffRepresentation, let p = NSBitmapImageRep(data: t)?.representation(using: .png, properties: [:]) {
                    try? p.write(to: URL(fileURLWithPath: dosar + "/fereastra.png"))
                }
                DispatchQueue.main.asyncAfter(deadline: .now() + 4) { fflush(stdout); NSApp.terminate(nil) }
            }
        }
    }
}

let app = NSApplication.shared
let delegat = Aplicatie()
app.delegate = delegat
app.setActivationPolicy(.regular)
app.run()
