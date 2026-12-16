// App "Tờ rơi" cho iPhone: mở trang GAS toàn màn hình (WKWebView).
// Link GAS KHÔNG nằm trong code: lần đầu mở app, dán link 1 lần, app tự nhớ.
import UIKit
import WebKit

let kURL = "toroi.execURL"

func normalizeURL(_ s: String) -> URL? {
    let t = s.trimmingCharacters(in: .whitespacesAndNewlines)
    // nhận link /exec, link trang cài app (?g=ID) hoặc chỉ ID
    if let r = t.range(of: "/macros/s/([A-Za-z0-9_-]{20,})", options: .regularExpression) {
        let id = t[r].replacingOccurrences(of: "/macros/s/", with: "")
        return URL(string: "https://script.google.com/macros/s/\(id)/exec")
    }
    if let r = t.range(of: "[?&]g=([A-Za-z0-9_-]{20,})", options: .regularExpression) {
        let id = t[r].replacingOccurrences(of: "?g=", with: "").replacingOccurrences(of: "&g=", with: "")
        return URL(string: "https://script.google.com/macros/s/\(id)/exec")
    }
    if t.range(of: "^[A-Za-z0-9_-]{20,}$", options: .regularExpression) != nil {
        return URL(string: "https://script.google.com/macros/s/\(t)/exec")
    }
    return nil
}

class VC: UIViewController, WKNavigationDelegate, WKUIDelegate {
    var web: WKWebView!
    let spinner = UIActivityIndicatorView(style: .large)
    let inApp = ["script.google.com", "script.googleusercontent.com", "googleusercontent.com", "accounts.google.com", "www.google.com", "docs.google.com"]

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .systemBackground
        let cfg = WKWebViewConfiguration()
        cfg.allowsInlineMediaPlayback = true
        cfg.websiteDataStore = .default()
        cfg.preferences.javaScriptCanOpenWindowsAutomatically = true
        web = WKWebView(frame: .zero, configuration: cfg)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.customUserAgent = nil
        web.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(web)
        let g = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            web.topAnchor.constraint(equalTo: g.topAnchor),
            web.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            web.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: view.trailingAnchor)])
        spinner.translatesAutoresizingMaskIntoConstraints = false
        spinner.hidesWhenStopped = true
        view.addSubview(spinner)
        NSLayoutConstraint.activate([spinner.centerXAnchor.constraint(equalTo: view.centerXAnchor), spinner.centerYAnchor.constraint(equalTo: view.centerYAnchor)])
        // giữ 2 ngón tay 1 giây: menu Tải lại / Đổi link
        let lp = UILongPressGestureRecognizer(target: self, action: #selector(menu(_:)))
        lp.numberOfTouchesRequired = 2
        lp.minimumPressDuration = 0.8
        web.addGestureRecognizer(lp)
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        if web.url == nil { start() }
    }

    func start() {
        if let s = UserDefaults.standard.string(forKey: kURL), let u = URL(string: s) {
            spinner.startAnimating()
            web.load(URLRequest(url: u))
        } else { askURL(first: true) }
    }

    func askURL(first: Bool) {
        let a = UIAlertController(title: first ? "Cài đặt lần đầu" : "Đổi link app",
                                  message: "Dán link app GAS (URL ứng dụng web, đuôi /exec) hoặc link cài app.", preferredStyle: .alert)
        a.addTextField { tf in
            tf.placeholder = "https://script.google.com/macros/s/…/exec"
            tf.keyboardType = .URL
            tf.autocapitalizationType = .none
            tf.text = first ? UIPasteboard.general.string : UserDefaults.standard.string(forKey: kURL)
        }
        a.addAction(UIAlertAction(title: "Lưu", style: .default) { _ in
            if let u = normalizeURL(a.textFields?.first?.text ?? "") {
                UserDefaults.standard.set(u.absoluteString, forKey: kURL)
                self.spinner.startAnimating()
                self.web.load(URLRequest(url: u))
            } else {
                let e = UIAlertController(title: "Link không đúng", message: "Link phải có dạng …/macros/s/…/exec", preferredStyle: .alert)
                e.addAction(UIAlertAction(title: "Nhập lại", style: .default) { _ in self.askURL(first: first) })
                self.present(e, animated: true)
            }
        })
        if !first { a.addAction(UIAlertAction(title: "Huỷ", style: .cancel)) }
        present(a, animated: true)
    }

    @objc func menu(_ g: UILongPressGestureRecognizer) {
        guard g.state == .began, presentedViewController == nil else { return }
        let a = UIAlertController(title: "Tờ rơi", message: nil, preferredStyle: .actionSheet)
        a.addAction(UIAlertAction(title: "🔄 Tải lại", style: .default) { _ in self.start() })
        a.addAction(UIAlertAction(title: "🔗 Đổi link app", style: .default) { _ in self.askURL(first: false) })
        a.addAction(UIAlertAction(title: "Đóng", style: .cancel))
        a.popoverPresentationController?.sourceView = view
        a.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        present(a, animated: true)
    }

    func isInApp(_ u: URL) -> Bool {
        guard let h = u.host?.lowercased() else { return true }
        return inApp.contains { h == $0 || h.hasSuffix("." + $0) }
    }

    // link ngoài (Maps, Zalo, gọi điện, Drive…) mở bằng app khác; trang GAS ở lại trong app
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let u = a.request.url else { return decisionHandler(.allow) }
        let sch = (u.scheme ?? "").lowercased()
        if sch == "about" || sch == "blob" || sch == "data" || sch == "javascript" { return decisionHandler(.allow) }
        if sch != "http" && sch != "https" {
            UIApplication.shared.open(u); return decisionHandler(.cancel)
        }
        if a.targetFrame?.isMainFrame == true && !isInApp(u) && a.navigationType == .linkActivated {
            UIApplication.shared.open(u); return decisionHandler(.cancel)
        }
        decisionHandler(.allow)
    }

    // target=_blank / window.open
    func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures f: WKWindowFeatures) -> WKWebView? {
        if let u = a.request.url, u.absoluteString != "about:blank" {
            if isInApp(u) && (u.host ?? "").contains("script.google") { w.load(a.request) } else { UIApplication.shared.open(u) }
        }
        return nil
    }

    func webView(_ w: WKWebView, didFinish n: WKNavigation!) { spinner.stopAnimating() }
    func webView(_ w: WKWebView, didFail n: WKNavigation!, withError e: Error) { failed(e) }
    func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) { failed(e) }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { start() }

    func failed(_ e: Error) {
        spinner.stopAnimating()
        if (e as NSError).code == NSURLErrorCancelled { return }
        let a = UIAlertController(title: "Không tải được", message: "Kiểm tra mạng rồi thử lại.\n(\(e.localizedDescription))", preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Thử lại", style: .default) { _ in self.start() })
        a.addAction(UIAlertAction(title: "Đổi link app", style: .default) { _ in self.askURL(first: false) })
        if presentedViewController == nil { present(a, animated: true) }
    }

    // alert / confirm / prompt của trang
    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: m, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        present(a, animated: true)
    }
    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: m, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "Huỷ", style: .cancel) { _ in completionHandler(false) })
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        present(a, animated: true)
    }
    func webView(_ w: WKWebView, runJavaScriptTextInputPanelWithPrompt p: String, defaultText d: String?, initiatedByFrame f: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let a = UIAlertController(title: nil, message: p, preferredStyle: .alert)
        a.addTextField { $0.text = d }
        a.addAction(UIAlertAction(title: "Huỷ", style: .cancel) { _ in completionHandler(nil) })
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(a.textFields?.first?.text) })
        present(a, animated: true)
    }
    // camera / micro: cho phép luôn (iOS 15+), không hỏi lại mỗi lần
    @available(iOS 15.0, *)
    func webView(_ w: WKWebView, requestMediaCapturePermissionFor o: WKSecurityOrigin, initiatedByFrame f: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(.grant)
    }
}

class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ app: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        window = UIWindow(frame: UIScreen.main.bounds)
        window?.rootViewController = VC()
        window?.makeKeyAndVisible()
        return true
    }
}

UIApplicationMain(CommandLine.argc, CommandLine.unsafeArgv, nil, NSStringFromClass(AppDelegate.self))
