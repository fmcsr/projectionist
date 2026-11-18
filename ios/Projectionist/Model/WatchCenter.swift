import ActivityKit
import Foundation
import Observation
import UserNotifications

/// A watch-along clock: where the film was (`base`) at a moment (`anchor`), and whether it runs. The position is
/// worked out from the time, so it survives the app sleeping, quitting and coming back.
nonisolated struct WatchClock: Codable, Hashable, Sendable {
    var cut: String
    var base: Double
    var anchor: Date
    var playing: Bool

    func position(at now: Date, end: Double) -> Double {
        min(end, max(0, playing ? base + now.timeIntervalSince(anchor) : base))
    }
}

/// Watch-along sessions: the clock of each title you watched along with, the one in progress (shown in the tab bar's
/// accessory and on the Lock Screen), and your choices for the dark room and vibration. While a film plays, facts
/// arrive in the app, as notifications when the phone is locked, and on the Live Activity.
@MainActor @Observable final class WatchCenter {
    static let shared = WatchCenter()

    private(set) var clocks: [String: WatchClock] = [:]
    /// The session in progress: the title you last started watching along with, until you close it.
    private(set) var current: String?
    var dim = false { didSet { save() } }
    var buzz = true { didSet { save() } }

    private struct Stored: Codable {
        var clocks: [String: WatchClock]
        var current: String?
        var dim: Bool
        var buzz: Bool
    }

    private static let key = "watch.v1"
    private var ticker: Task<Void, Never>?
    private var shownCount: [String: Int] = [:]

    private init() {
        if let data = UserDefaults.standard.data(forKey: Self.key), let s = try? JSONDecoder().decode(Stored.self, from: data) {
            clocks = s.clocks
            current = s.current
            dim = s.dim
            buzz = s.buzz
        }
        if let current { sync(current) }
    }

    private func save() {
        let s = Stored(clocks: clocks, current: current, dim: dim, buzz: buzz)
        if let data = try? JSONEncoder().encode(s) { UserDefaults.standard.set(data, forKey: Self.key) }
    }

    // MARK: Reading

    func film(_ ref: String) -> (title: Title, book: FactBook)? {
        guard let t = Catalog.shared.title(ref: ref), let b = Catalog.shared.book(t) else { return nil }
        return (t, b)
    }

    /// The clock of a title, starting paused at 00:00:00 in the cut you chose on its page.
    func clock(_ ref: String, preferredCut: String? = nil) -> WatchClock {
        if let c = clocks[ref] { return c }
        let cut = film(ref)?.book.cut(preferredCut).id ?? ""
        return WatchClock(cut: cut, base: 0, anchor: .now, playing: false)
    }

    func position(_ ref: String, at now: Date = .now) -> Double {
        guard let f = film(ref) else { return 0 }
        let c = clock(ref)
        return c.position(at: now, end: f.book.cut(c.cut).seconds)
    }

    /// Playing, and the film is not over.
    func isPlaying(_ ref: String, at now: Date = .now) -> Bool {
        guard let f = film(ref), let c = clocks[ref], c.playing else { return false }
        return c.position(at: now, end: f.book.cut(c.cut).seconds) < f.book.cut(c.cut).seconds
    }

    // MARK: Changing

    func play(_ ref: String) {
        guard let f = film(ref) else { return }
        let c = clock(ref)
        let end = f.book.cut(c.cut).seconds
        let at = c.position(at: .now, end: end)
        commit(ref, WatchClock(cut: c.cut, base: at >= end ? 0 : at, anchor: .now, playing: true))
        Task { await requestNotifications() }
    }

    func pause(_ ref: String) {
        let c = clock(ref)
        commit(ref, WatchClock(cut: c.cut, base: position(ref), anchor: .now, playing: false))
    }

    func toggle(_ ref: String) { isPlaying(ref) ? pause(ref) : play(ref) }

    func seek(_ ref: String, to seconds: Double) {
        guard let f = film(ref) else { return }
        let c = clock(ref)
        let end = f.book.cut(c.cut).seconds
        commit(ref, WatchClock(cut: c.cut, base: min(end, max(0, seconds)), anchor: .now, playing: isPlaying(ref)))
    }

    func nudge(_ ref: String, by seconds: Double) { seek(ref, to: position(ref) + seconds) }

    func setCut(_ ref: String, _ cut: String) {
        commit(ref, WatchClock(cut: cut, base: position(ref), anchor: .now, playing: isPlaying(ref)))
    }

    /// Ends the session in progress: the clock stays where it was, paused, for next time.
    func close(_ ref: String) {
        if isPlaying(ref) { pause(ref) }
        if current == ref { current = nil }
        save()
        ticker?.cancel()
        Task { await Self.endActivities() }
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: pendingIDs(ref))
    }

    /// Updates the session's Live Activity, or starts it in place of any other.
    @concurrent private static func show(_ attributes: WatchActivityAttributes, _ content: ActivityContent<WatchActivityAttributes.ContentState>) async {
        let all = Activity<WatchActivityAttributes>.activities
        if let a = all.first(where: { $0.attributes == attributes }) {
            await a.update(content)
        } else if ActivityAuthorizationInfo().areActivitiesEnabled {
            for a in all { await a.end(nil, dismissalPolicy: .immediate) }
            _ = try? Activity.request(attributes: attributes, content: content, pushType: nil)
        }
    }

    @concurrent private static func endActivities() async {
        for a in Activity<WatchActivityAttributes>.activities { await a.end(nil, dismissalPolicy: .immediate) }
    }

    func handle(_ command: WatchCommand) {
        guard let ref = current else { return }
        switch command {
        case .toggle: toggle(ref)
        case .back10: nudge(ref, by: -10)
        case .forward10: nudge(ref, by: 10)
        }
    }

    private func commit(_ ref: String, _ clock: WatchClock) {
        clocks[ref] = clock
        current = ref
        save()
        sync(ref)
    }

    /// Brings the Live Activity, the scheduled notifications and the ticker in line with the clock.
    private func sync(_ ref: String) {
        guard let f = film(ref) else { return }
        let c = clock(ref)
        let cut = f.book.cut(c.cut)
        let timeline = f.book.timeline(cut)
        let now = Date.now
        let at = c.position(at: now, end: cut.seconds)
        let playing = isPlaying(ref, at: now)
        let shown = timeline.filter { $0.at <= at }
        shownCount[ref] = shown.count

        // Live Activity: started by the first play, kept while the session is open.
        if playing || !Activity<WatchActivityAttributes>.activities.isEmpty {
            let attributes = WatchActivityAttributes(ref: ref, title: f.title.name, cut: cut.short, runtime: cut.seconds, total: timeline.count, bg: f.title.palette.bg, accent: f.title.theme.sig)
            let latest = shown.last
            let state = WatchActivityAttributes.ContentState(
                filmStart: now.addingTimeInterval(-at),
                position: at,
                playing: playing,
                since: now,
                latestTitle: latest?.fact.title,
                latestCode: latest.map { "\(Timecode.string($0.at)) · \($0.fact.category.up)" },
                nextAt: timeline.first { $0.at > at }?.at,
                shown: shown.count
            )
            // Stale when the next fact's moment comes: if the app is asleep by then, the Live Activity says so.
            let staleDate = playing ? state.nextAt.map { now.addingTimeInterval($0 - at + 1) } : nil
            let content = ActivityContent(state: state, staleDate: staleDate)
            Task { await Self.show(attributes, content) }
        }

        // Notifications for the facts still to come, when the phone is locked or the app is in the background.
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: pendingIDs(ref))
        if playing {
            for item in timeline where item.at > at {
                let content = UNMutableNotificationContent()
                content.title = item.fact.title
                content.subtitle = "\(f.title.name) · \(Timecode.string(item.at))"
                content.body = item.fact.spoiler ? String(localized: "Spoiler. Open to read.") : RichText.plain(item.fact.body)
                content.threadIdentifier = ref
                content.sound = buzz ? .default : nil
                content.interruptionLevel = .active
                content.userInfo = ["ref": ref, "fact": item.fact.id]
                let trigger = UNTimeIntervalNotificationTrigger(timeInterval: max(1, item.at - at), repeats: false)
                center.add(UNNotificationRequest(identifier: "fact-\(ref)-\(item.fact.id)", content: content, trigger: trigger))
            }
        }

        // While the app runs, a fact's arrival updates the Live Activity.
        ticker?.cancel()
        if playing {
            ticker = Task { [weak self] in
                while !Task.isCancelled {
                    try? await Task.sleep(for: .seconds(1))
                    guard let self, !Task.isCancelled else { return }
                    let now = Date.now
                    let at = self.position(ref, at: now)
                    let count = timeline.filter { $0.at <= at }.count
                    if count != self.shownCount[ref] || !self.isPlaying(ref, at: now) {
                        self.sync(ref)
                        return
                    }
                }
            }
        }
    }

    private func pendingIDs(_ ref: String) -> [String] {
        (film(ref)?.book.facts ?? []).map { "fact-\(ref)-\($0.id)" }
    }

    private func requestNotifications() async {
        let center = UNUserNotificationCenter.current()
        guard await center.notificationSettings().authorizationStatus == .notDetermined else { return }
        _ = try? await center.requestAuthorization(options: [.alert, .sound])
        if let current { sync(current) }
    }
}

extension WatchActivityAttributes: Equatable {
    nonisolated static func == (a: Self, b: Self) -> Bool { a.ref == b.ref && a.cut == b.cut }
}
