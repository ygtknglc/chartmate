import Cocoa
import UserNotifications
import WebKit

/// Turns card due dates sent by the web app into macOS notifications at 09:00.
/// Scheduled notifications are delivered even when ChartMate is closed.
final class ReminderScheduler: NSObject, WKScriptMessageHandler, UNUserNotificationCenterDelegate {
    private let sentKey = "sentReminders"

    override init() {
        super.init()
        UNUserNotificationCenter.current().delegate = self
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let items = message.body as? [[String: String]] else { return }
        let center = UNUserNotificationCenter.current()
        // Don't ask for permission until there is something to remind about.
        if items.isEmpty {
            center.removeAllPendingNotificationRequests()
            return
        }
        center.requestAuthorization(options: [.alert, .sound]) { [weak self] granted, error in
            if let error { NSLog("Notifications unavailable: \(error.localizedDescription)") }
            guard granted else { return }
            DispatchQueue.main.async { self?.schedule(items) }
        }
    }

    private func schedule(_ items: [[String: String]]) {
        let center = UNUserNotificationCenter.current()
        center.removeAllPendingNotificationRequests()
        var sent = Set(UserDefaults.standard.stringArray(forKey: sentKey) ?? [])

        for item in items {
            guard let id = item["id"], let title = item["title"], let date = item["date"] else { continue }
            let parts = date.split(separator: "-").compactMap { Int($0) }
            guard parts.count == 3 else { continue }
            var when = DateComponents(year: parts[0], month: parts[1], day: parts[2], hour: 9)
            when.calendar = Calendar.current
            guard let fireDate = when.date else { continue }

            var trigger: UNNotificationTrigger = UNCalendarNotificationTrigger(dateMatching: when, repeats: false)
            if fireDate <= Date() {
                // Due today and 09:00 has passed: tell once, not on every edit.
                let key = "\(id)@\(date)"
                if !Calendar.current.isDateInToday(fireDate) || sent.contains(key) { continue }
                sent.insert(key)
                trigger = UNTimeIntervalNotificationTrigger(timeInterval: 5, repeats: false)
            }

            let content = UNMutableNotificationContent()
            content.title = title
            content.body = item["body"] ?? ""
            content.sound = .default
            center.add(UNNotificationRequest(identifier: "\(id)@\(date)", content: content, trigger: trigger))
        }
        UserDefaults.standard.set(Array(sent.suffix(200)), forKey: sentKey)
    }

    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        willPresent notification: UNNotification,
        withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
    ) {
        completionHandler([.banner, .sound])
    }
}
