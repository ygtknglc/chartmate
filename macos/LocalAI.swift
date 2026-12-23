import Cocoa
import WebKit

/// Forwards chat requests from the web app to a local Ollama, starting it if needed.
final class LocalAIBridge: NSObject, WKScriptMessageHandlerWithReply {
    private let base = URL(string: "http://127.0.0.1:11434")!
    private var server: Process?

    func userContentController(
        _ controller: WKUserContentController,
        didReceive message: WKScriptMessage,
        replyHandler: @escaping (Any?, String?) -> Void
    ) {
        guard JSONSerialization.isValidJSONObject(message.body),
              let body = try? JSONSerialization.data(withJSONObject: message.body) else {
            replyHandler(nil, "Bad request")
            return
        }
        ensureServer(attempts: 20) { [base] running in
            guard running else {
                replyHandler(nil, "Ollama is not installed or did not start")
                return
            }
            var request = URLRequest(url: base.appendingPathComponent("api/chat"), timeoutInterval: 180)
            request.httpMethod = "POST"
            request.httpBody = body
            URLSession.shared.dataTask(with: request) { data, _, error in
                DispatchQueue.main.async {
                    let json = data.flatMap { try? JSONSerialization.jsonObject(with: $0) } as? [String: Any]
                    if let content = (json?["message"] as? [String: Any])?["content"] as? String {
                        replyHandler(content, nil)
                    } else {
                        replyHandler(nil, json?["error"] as? String ?? error?.localizedDescription ?? "No answer")
                    }
                }
            }.resume()
        }
    }

    /// Stops the server only if this app started it.
    func shutdown() {
        server?.terminate()
    }

    private func ensureServer(attempts: Int, done: @escaping (Bool) -> Void) {
        let probe = URLRequest(url: base.appendingPathComponent("api/version"), timeoutInterval: 1)
        URLSession.shared.dataTask(with: probe) { [weak self] data, _, _ in
            DispatchQueue.main.async {
                guard let self else { return }
                if data != nil {
                    done(true)
                } else if attempts > 0, self.startServer() {
                    DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
                        self.ensureServer(attempts: attempts - 1, done: done)
                    }
                } else {
                    done(false)
                }
            }
        }.resume()
    }

    private func startServer() -> Bool {
        if server?.isRunning == true { return true }
        let paths = [
            "/opt/homebrew/bin/ollama",
            "/usr/local/bin/ollama",
            "/Applications/Ollama.app/Contents/Resources/ollama",
        ]
        guard let path = paths.first(where: FileManager.default.isExecutableFile(atPath:)) else { return false }
        let process = Process()
        process.executableURL = URL(fileURLWithPath: path)
        process.arguments = ["serve"]
        process.standardOutput = FileHandle.nullDevice
        process.standardError = FileHandle.nullDevice
        do { try process.run() } catch { return false }
        server = process
        return true
    }
}
