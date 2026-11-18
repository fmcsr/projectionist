import ActivityKit
import AppIntents
import SwiftUI

// Shared by the app and the widget extension: the watch-along Live Activity and the buttons on it.

/// The Live Activity of a watch-along session. The film, its cut and its colors stay fixed; the clock and the facts
/// change with each update.
nonisolated struct WatchActivityAttributes: ActivityAttributes {
    nonisolated struct ContentState: Codable, Hashable, Sendable {
        /// The wall-clock time of the film's 00:00:00 while it plays, so the system can run the clock by itself.
        var filmStart: Date
        /// Seconds into the film when this state was made.
        var position: Double
        var playing: Bool
        /// When this state was made: the lower end of the countdown to the next fact.
        var since: Date
        /// The latest fact that has come: its title, and its timecode and category ("00:16:00 · CAMEO").
        var latestTitle: String?
        var latestCode: String?
        /// When the next fact comes, in seconds into the film, and its timecode.
        var nextAt: Double?
        /// How many facts have come.
        var shown: Int
    }

    var ref: String
    var title: String
    var cut: String
    /// The cut's runtime in seconds.
    var runtime: Double
    /// Facts in this cut.
    var total: Int
    /// The film's poster colors: background and accent, as "#rrggbb".
    var bg: String
    var accent: String
}

nonisolated enum Timecode {
    /// "01:42:07"
    static func string(_ seconds: Double) -> String {
        let t = max(0, Int(seconds))
        return String(format: "%02d:%02d:%02d", t / 3600, t % 3600 / 60, t % 60)
    }
}

extension Color {
    /// A color from "#rrggbb".
    nonisolated init(hex: String) {
        var v: UInt64 = 0
        Scanner(string: hex.trimmingCharacters(in: CharacterSet(charactersIn: "#"))).scanHexInt64(&v)
        self.init(.sRGB, red: Double((v >> 16) & 0xFF) / 255, green: Double((v >> 8) & 0xFF) / 255, blue: Double(v & 0xFF) / 255)
    }
}

/// What the Lock Screen's buttons ask the watch-along clock to do.
nonisolated enum WatchCommand: String, AppEnum, Sendable {
    case toggle, back10, forward10

    static let typeDisplayRepresentation: TypeDisplayRepresentation = "Watch-along control"
    static let caseDisplayRepresentations: [WatchCommand: DisplayRepresentation] = [
        .toggle: "Play or pause",
        .back10: "Back 10 seconds",
        .forward10: "Forward 10 seconds",
    ]
}

/// The app sets the handler when it launches; Live Activity buttons run in the app's process.
@MainActor enum WatchCommands {
    static var handler: ((WatchCommand) -> Void)?
    static func run(_ command: WatchCommand) { handler?(command) }
}

/// A button on the watch-along Live Activity: pause, resume or nudge the clock without opening the app.
struct WatchControlIntent: LiveActivityIntent {
    static let title: LocalizedStringResource = "Control watch-along"
    static let isDiscoverable = false

    @Parameter(title: "Command") var command: WatchCommand

    init() {}
    init(_ command: WatchCommand) { self.command = command }

    func perform() async throws -> some IntentResult {
        await WatchCommands.run(command)
        return .result()
    }
}
