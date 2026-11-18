import Observation
import SwiftUI

enum AppTab: Hashable {
    case home, diary, lists, profile, log, search
}

/// Where a link goes. A title remembers which card it opened from, so the page can zoom out of that card.
enum Route: Hashable {
    case title(String, from: String? = nil)
    case person(String)
    case memberList(String)
    case myList(String)
    case lists
}

/// The log sheet: for a title, for an entry you are editing, or empty to pick a title first.
struct LogRequest: Identifiable {
    let id = UUID()
    var ref: String?
    var entryID: String?
}

/// App-wide navigation state: the selected tab, each tab's stack, and what is presented over them. App Intents and
/// notifications drive the app through this too.
@MainActor @Observable final class AppModel {
    static let shared = AppModel()

    var tab: AppTab = .home
    var paths: [AppTab: [Route]] = [:]
    var log: LogRequest?
    /// The title whose watch-along is on screen.
    var watching: String?
    var toast: String?
    private var toastTask: Task<Void, Never>?

    func path(_ tab: AppTab) -> Binding<[Route]> {
        Binding { self.paths[tab] ?? [] } set: { self.paths[tab] = $0 }
    }

    func show(_ route: Route) {
        if tab == .log { tab = .home }
        paths[tab, default: []].append(route)
    }

    /// Opens a title's page from outside the app (Siri, Spotlight, a notification).
    func open(ref: String) {
        log = nil
        watching = nil
        if tab == .log { tab = .home }
        paths[tab] = [.title(ref)]
    }

    func say(_ message: String) {
        toastTask?.cancel()
        withAnimation(.smooth) { toast = message }
        toastTask = Task {
            try? await Task.sleep(for: .seconds(2.6))
            guard !Task.isCancelled else { return }
            withAnimation(.smooth) { toast = nil }
        }
    }
}

extension EnvironmentValues {
    /// The namespace a tab's cards and pages share for zoom transitions.
    @Entry var zoom: Namespace.ID?
    /// The current page's colors.
    @Entry var theme: Theme = .neutral
}
