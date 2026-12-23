import Carbon.HIToolbox
import Cocoa
import WebKit

/// A small floating field, opened from anywhere with Option+Shift+Space, that adds a card
/// through the web app's quick-add parser. There is only one web view, so one source of truth.
final class QuickNoteController: NSObject, NSTextFieldDelegate {
    private final class KeyPanel: NSPanel {
        override var canBecomeKey: Bool { true }
    }

    private weak var webView: WKWebView?
    private let panel: NSPanel
    private let field = NSTextField(frame: NSRect(x: 16, y: 16, width: 448, height: 28))
    private var hotKey: EventHotKeyRef?

    init(webView: WKWebView) {
        self.webView = webView
        panel = KeyPanel(
            contentRect: NSRect(x: 0, y: 0, width: 480, height: 60),
            styleMask: [.titled, .closable, .nonactivatingPanel],
            backing: .buffered,
            defer: false
        )
        super.init()

        let turkish = Locale.preferredLanguages.first?.hasPrefix("tr") ?? false
        panel.title = turkish ? "Hızlı Not" : "Quick Note"
        panel.level = .floating
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        panel.isReleasedWhenClosed = false
        panel.hidesOnDeactivate = false
        panel.appearance = NSAppearance(named: .darkAqua)

        field.placeholderString = turkish ? "Okul: rapor yarın" : "School: report tomorrow"
        field.font = .systemFont(ofSize: 15)
        field.focusRingType = .none
        field.delegate = self
        panel.contentView?.addSubview(field)

        registerHotKey()
    }

    func show() {
        panel.center()
        panel.makeKeyAndOrderFront(nil)
        panel.makeFirstResponder(field)
    }

    private func registerHotKey() {
        var spec = EventTypeSpec(
            eventClass: OSType(kEventClassKeyboard),
            eventKind: UInt32(kEventHotKeyPressed)
        )
        InstallEventHandler(
            GetApplicationEventTarget(),
            { _, _, context in
                Unmanaged<QuickNoteController>.fromOpaque(context!).takeUnretainedValue().show()
                return noErr
            },
            1,
            &spec,
            Unmanaged.passUnretained(self).toOpaque(),
            nil
        )
        let status = RegisterEventHotKey(
            UInt32(kVK_Space),
            UInt32(optionKey | shiftKey),
            EventHotKeyID(signature: OSType(0x43_48_4D_54), id: 1),
            GetApplicationEventTarget(),
            0,
            &hotKey
        )
        if status != noErr { NSLog("Quick note hotkey unavailable: \(status)") }
    }

    private func submit() {
        let text = field.stringValue.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else { return }
        webView?.callAsyncJavaScript(
            "return window.chartmateQuickAdd(text)",
            arguments: ["text": text],
            in: nil,
            in: .page
        ) { [weak self] result in
            // Keep the text if the card was not added, so nothing typed is lost.
            if case .success(let value) = result, value as? Bool == true {
                self?.field.stringValue = ""
                self?.panel.orderOut(nil)
            } else {
                NSSound.beep()
            }
        }
    }

    func control(_ control: NSControl, textView: NSTextView, doCommandBy selector: Selector) -> Bool {
        if selector == #selector(NSResponder.insertNewline(_:)) {
            submit()
            return true
        }
        if selector == #selector(NSResponder.cancelOperation(_:)) {
            panel.orderOut(nil)
            return true
        }
        return false
    }
}
