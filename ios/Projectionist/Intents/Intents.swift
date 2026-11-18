import AppIntents
import CoreSpotlight

// Siri, Shortcuts and Spotlight: titles as entities, and the three things you do most — open a title, log it, and
// start its watch-along.

nonisolated struct TitleEntity: AppEntity, IndexedEntity {
    static let typeDisplayRepresentation: TypeDisplayRepresentation = "Film or series"
    static let defaultQuery = TitleQuery()

    /// "movie:jaws"
    let id: String
    let name: String
    let year: String
    let poster: String

    init(_ t: Title) {
        id = t.ref
        name = t.name
        year = t.year
        poster = t.posterImage
    }

    var displayRepresentation: DisplayRepresentation {
        DisplayRepresentation(title: "\(name)", subtitle: "\(year)", image: DisplayRepresentation.Image(named: poster))
    }
}

nonisolated struct TitleQuery: EntityStringQuery {
    func entities(for identifiers: [String]) async throws -> [TitleEntity] {
        identifiers.compactMap { Catalog.shared.title(ref: $0).map(TitleEntity.init) }
    }

    func entities(matching string: String) async throws -> [TitleEntity] {
        Catalog.shared.search(string).titles.map(TitleEntity.init)
    }

    func suggestedEntities() async throws -> [TitleEntity] {
        (Catalog.shared.home(.movie).popular + Catalog.shared.home(.tv).popular).map(TitleEntity.init)
    }
}

struct OpenTitleIntent: OpenIntent {
    static let title: LocalizedStringResource = "Open film or series"

    @Parameter(title: "Title") var target: TitleEntity

    @MainActor func perform() async throws -> some IntentResult {
        AppModel.shared.open(ref: target.id)
        return .result()
    }
}

struct LogTitleIntent: AppIntent {
    static let title: LocalizedStringResource = "Log a film or series"
    static let description = IntentDescription("Opens the log for a title you watched: the day, the cut, your rating and a review.")
    static let supportedModes: IntentModes = .foreground

    @Parameter(title: "Title") var film: TitleEntity

    @MainActor func perform() async throws -> some IntentResult {
        AppModel.shared.watching = nil
        AppModel.shared.log = LogRequest(ref: film.id)
        return .result()
    }
}

struct StartWatchAlongIntent: AppIntent {
    static let title: LocalizedStringResource = "Start watch-along"
    static let description = IntentDescription("Starts a film's watch-along clock, so each fact arrives as its moment comes.")
    static let supportedModes: IntentModes = .foreground

    @Parameter(title: "Title") var film: TitleEntity

    @MainActor func perform() async throws -> some IntentResult & ProvidesDialog {
        guard WatchCenter.shared.film(film.id) != nil else {
            return .result(dialog: "Facts for \(film.name) are in the works; watch-along opens once they are ready.")
        }
        AppModel.shared.log = nil
        AppModel.shared.watching = film.id
        WatchCenter.shared.play(film.id)
        return .result(dialog: "Watch-along started for \(film.name).")
    }
}

struct ProjectionistShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: StartWatchAlongIntent(),
            phrases: [
                "Start watch-along in \(.applicationName)",
                "Watch along with \(\.$film) in \(.applicationName)",
            ],
            shortTitle: "Watch-along",
            systemImageName: "play.fill"
        )
        AppShortcut(
            intent: LogTitleIntent(),
            phrases: [
                "Log a film in \(.applicationName)",
                "Log \(\.$film) in \(.applicationName)",
            ],
            shortTitle: "Log",
            systemImageName: "plus"
        )
        AppShortcut(
            intent: OpenTitleIntent(),
            phrases: [
                "Open \(\.$target) in \(.applicationName)",
            ],
            shortTitle: "Open a title",
            systemImageName: "film"
        )
    }
}

enum Spotlight {
    /// Puts every title in Spotlight, so searching the phone finds them and opens their page.
    static func index() async {
        try? await CSSearchableIndex.default().indexAppEntities(Catalog.shared.titles.map(TitleEntity.init))
    }
}
