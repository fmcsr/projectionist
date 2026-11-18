import SwiftData
import SwiftUI
import UserNotifications

@main
struct ProjectionistApp: App {
    private let container: ModelContainer

    init() {
        do {
            container = try ModelContainer(for: DiaryEntry.self, TitleMark.self, UserList.self, FactReaction.self, Profile.self)
        } catch {
            fatalError("Could not open the library: \(error)")
        }
        Seed.runIfNeeded(container.mainContext)
        // Buttons on the Live Activity run here, in the app's process.
        WatchCommands.handler = { WatchCenter.shared.handle($0) }
        UNUserNotificationCenter.current().delegate = NotificationRouter.shared
    }

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(AppModel.shared)
                .environment(WatchCenter.shared)
                .preferredColorScheme(.dark)
                .task { await Spotlight.index() }
        }
        .modelContainer(container)
    }
}

/// A fact's notification opens its watch-along; while that watch-along is on screen, its notifications stay quiet.
final class NotificationRouter: NSObject, UNUserNotificationCenterDelegate, Sendable {
    static let shared = NotificationRouter()

    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification) async -> UNNotificationPresentationOptions {
        let ref = notification.request.content.userInfo["ref"] as? String
        let onScreen = await MainActor.run { AppModel.shared.watching != nil && AppModel.shared.watching == ref }
        return onScreen ? [] : [.banner, .list]
    }

    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse) async {
        guard let ref = response.notification.request.content.userInfo["ref"] as? String else { return }
        await MainActor.run { AppModel.shared.watching = ref }
    }
}
