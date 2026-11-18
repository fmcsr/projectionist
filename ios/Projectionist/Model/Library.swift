import Foundation
import SwiftData

// What you keep: your diary, what you did with each title, your lists, your reactions to facts and your profile.
// Stored with SwiftData on the device. Titles are referred to as on the site: "movie:jaws".

@Model final class DiaryEntry {
    @Attribute(.unique) var id: String
    var ref: String
    /// The day you watched it (noon, local time).
    var day: Date
    /// "21:40", when you said.
    var time: String?
    /// The cut you watched, for titles with facts.
    var cut: String?
    var rating: Double?
    var liked: Bool
    var rewatch: Bool
    var review: String?
    var spoiler: Bool
    var created: Date
    /// A first launch's entries keep their review in both languages until you edit them.
    var seedID: String?

    init(id: String = UUID().uuidString, ref: String, day: Date, time: String? = nil, cut: String? = nil, rating: Double? = nil, liked: Bool = false, rewatch: Bool = false, review: String? = nil, spoiler: Bool = false, seedID: String? = nil) {
        self.id = id
        self.ref = ref
        self.day = day
        self.time = time
        self.cut = cut
        self.rating = rating
        self.liked = liked
        self.rewatch = rewatch
        self.review = review
        self.spoiler = spoiler
        self.created = .now
        self.seedID = seedID
    }

    /// The review in the interface's language: a seeded entry's from the catalog, yours as you wrote it.
    var reviewText: String? {
        if let seedID, let e = Catalog.shared.raw.me.diary.first(where: { $0.id == seedID }) { return e.text?.text }
        return review?.isEmpty == false ? review : nil
    }
}

@Model final class TitleMark {
    @Attribute(.unique) var ref: String
    var watched: Bool
    var rating: Double?
    var likedAt: Date?
    var watchlistedAt: Date?

    init(ref: String, watched: Bool = false, rating: Double? = nil, likedAt: Date? = nil, watchlistedAt: Date? = nil) {
        self.ref = ref
        self.watched = watched
        self.rating = rating
        self.likedAt = likedAt
        self.watchlistedAt = watchlistedAt
    }

    var liked: Bool { likedAt != nil }
    var onWatchlist: Bool { watchlistedAt != nil }
}

@Model final class UserList {
    @Attribute(.unique) var id: String
    var name: String
    var desc: String
    var ranked: Bool
    var items: [String]
    var created: Date
    var updated: Date
    /// A first launch's lists keep their name and note in both languages until you edit them.
    var seedID: String?

    init(id: String = UUID().uuidString, name: String, desc: String = "", ranked: Bool = false, items: [String] = [], seedID: String? = nil, date: Date = .now) {
        self.id = id
        self.name = name
        self.desc = desc
        self.ranked = ranked
        self.items = items
        self.created = date
        self.updated = date
        self.seedID = seedID
    }

    private var seed: RawMyList? { seedID.flatMap { id in Catalog.shared.raw.myLists.first { $0.id == id } } }
    var displayName: String {
        let n = seed?.name.text ?? name
        return n.trimmingCharacters(in: .whitespaces).isEmpty ? String(localized: "Untitled list") : n
    }
    var displayDesc: String { seed?.desc?.text ?? desc }
    var titles: [Title] { items.compactMap { Catalog.shared.title(ref: $0) } }
}

@Model final class FactReaction {
    /// "movie:jaws#3"
    @Attribute(.unique) var key: String
    /// "new" or "knew"
    var value: String

    init(key: String, value: String) {
        self.key = key
        self.value = value
    }
}

@Model final class Profile {
    var name: String
    var handle: String
    var city: String
    var bio: String
    var hue: Double
    /// Films watched before this diary that it does not list.
    var watchedBefore: Int
    var thisYear: Int
    var following: Int
    var followers: Int
    /// Up to four favorites, in order.
    var favorites: [String]
    /// The sample member's profile keeps its city and bio in both languages until you edit them.
    var seeded: Bool

    init(name: String, handle: String, city: String = "", bio: String = "", hue: Double = 230, watchedBefore: Int = 0, thisYear: Int = 0, following: Int = 0, followers: Int = 0, favorites: [String] = [], seeded: Bool = false) {
        self.name = name
        self.handle = handle
        self.city = city
        self.bio = bio
        self.hue = hue
        self.watchedBefore = watchedBefore
        self.thisYear = thisYear
        self.following = following
        self.followers = followers
        self.favorites = favorites
        self.seeded = seeded
    }

    var displayCity: String { seeded ? Catalog.shared.raw.me.profile.city.text : city }
    var displayBio: String { seeded ? Catalog.shared.raw.me.profile.bio.text : bio }
}

/// The changes the screens make, in one place so the diary, the marks and the lists stay consistent.
extension ModelContext {
    func mark(_ ref: String) -> TitleMark? {
        try? fetch(FetchDescriptor<TitleMark>(predicate: #Predicate { $0.ref == ref })).first
    }

    /// The mark for a title, made when it is first needed.
    func markOrNew(_ ref: String) -> TitleMark {
        if let m = mark(ref) { return m }
        let m = TitleMark(ref: ref)
        insert(m)
        return m
    }

    func toggleWatched(_ ref: String) {
        let m = markOrNew(ref)
        m.watched.toggle()
        if m.watched { m.watchlistedAt = nil }
    }

    func toggleLiked(_ ref: String) {
        let m = markOrNew(ref)
        m.likedAt = m.likedAt == nil ? .now : nil
    }

    func toggleWatchlist(_ ref: String) {
        let m = markOrNew(ref)
        m.watchlistedAt = m.watchlistedAt == nil ? .now : nil
    }

    func rate(_ ref: String, _ rating: Double?) {
        let m = markOrNew(ref)
        m.rating = rating
        if rating != nil { m.watched = true }
    }

    /// Logging a title marks it watched, takes it off the watchlist and carries the rating and like to the title.
    func log(_ entry: DiaryEntry) {
        if entry.modelContext == nil { insert(entry) }
        let m = markOrNew(entry.ref)
        m.watched = true
        m.watchlistedAt = nil
        if let r = entry.rating { m.rating = r }
        if entry.liked, m.likedAt == nil { m.likedAt = .now }
    }

    func profile() -> Profile? { try? fetch(FetchDescriptor<Profile>()).first }

    func reaction(_ key: String) -> FactReaction? {
        try? fetch(FetchDescriptor<FactReaction>(predicate: #Predicate { $0.key == key })).first
    }

    /// "New to me" or "I knew it"; choosing the same one again takes it back.
    func react(_ key: String, _ value: String) {
        if let r = reaction(key) {
            if r.value == value { delete(r) } else { r.value = value }
        } else {
            insert(FactReaction(key: key, value: value))
        }
    }
}
