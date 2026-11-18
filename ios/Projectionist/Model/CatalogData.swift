import Foundation

// The sample catalog as the site keeps it (src/lib/catalog/sample/data.json and lists.ts), exported to
// Resources/Catalog.json by scripts/export-ios.mjs. These types only decode it; Catalog turns it into the app's types.

/// The language of the content: Turkish when the app runs in Turkish, English otherwise.
nonisolated enum Lang: String, Sendable {
    case tr, en

    static let current: Lang = Bundle.main.preferredLocalizations.first?.hasPrefix("tr") == true ? .tr : .en
    var locale: Locale { Locale(identifier: self == .tr ? "tr_TR" : "en_US") }
}

/// Text written in both languages.
nonisolated struct Bi: Codable, Hashable, Sendable {
    let tr: String
    let en: String
    var text: String { Lang.current == .tr ? tr : en }
}

/// `true`/`false` or `1`/`0` in the data.
nonisolated struct Flag: Decodable, Hashable, Sendable {
    let on: Bool
    init(from decoder: any Decoder) throws {
        let c = try decoder.singleValueContainer()
        if let b = try? c.decode(Bool.self) { on = b } else { on = (try? c.decode(Int.self)) == 1 }
    }
}

/// A string or a number in the data, as text.
nonisolated struct Scalar: Decodable, Hashable, Sendable {
    let text: String
    init(from decoder: any Decoder) throws {
        let c = try decoder.singleValueContainer()
        if let s = try? c.decode(String.self) { text = s } else if let i = try? c.decode(Int.self) { text = String(i) } else { text = String(try c.decode(Double.self)) }
    }
}

nonisolated struct Source: Hashable, Sendable {
    let name: String
    let url: URL?
}

/// One source, ["name", "url"], or several.
nonisolated struct Sources: Decodable, Hashable, Sendable {
    let list: [Source]
    init(from decoder: any Decoder) throws {
        let c = try decoder.singleValueContainer()
        let pairs: [[String]]
        if let many = try? c.decode([[String]].self) { pairs = many } else { pairs = [try c.decode([String].self)] }
        list = pairs.compactMap { $0.count == 2 ? Source(name: $0[0], url: URL(string: $0[1])) : nil }
    }
}

nonisolated enum Kind: String, Codable, Hashable, Sendable, CaseIterable {
    case movie, tv
}

nonisolated struct Palette: Codable, Hashable, Sendable {
    let bg, surface, tint, fg, paper, accent, ink: String
    let title: String?
}

nonisolated struct RawTitle: Decodable, Sendable {
    let id: String
    let kind: Kind
    let t: String
    let y: Int
    let ys: String?
    let d: String?
    let d_en: String?
    let tr: Bool?
    let aka: [String]?
    let g: [String]
    let pal: Palette
    let log: Bi
    let art: Bool
}

nonisolated struct RawAward: Decodable, Hashable, Sendable {
    let k: String
    let big: String
    let small: String
    let gist: String
}

nonisolated struct RawDetails: Decodable, Sendable {
    let summary: String
    let credits: [[String]]
    let cast: [[Scalar]]
    let awards: [RawAward]?
}

nonisolated struct RawVersion: Decodable, Sendable {
    let id: String
    let year: Int
    let min: Int
    let name: Bi
    let short: Bi
}

nonisolated struct RawFact: Decodable, Sendable {
    let at: [String: Double]
    let holds: [String]?
    let note: [String: Bi]?
    let cat: String
    let knew: Int
    let src: Sources
    let slug: Bi
    let title: Bi
    let body: Bi
    let spoiler: Flag?
    let disputed: Flag?
}

nonisolated struct RawBook: Decodable, Sendable {
    let versions: [RawVersion]
    let facts: [RawFact]
}

nonisolated struct RawCategory: Decodable, Sendable {
    let label: String
    let up: String
}

nonisolated struct RawMember: Decodable, Sendable {
    let name: String
    let h: Double
}

nonisolated struct RawReview: Decodable, Sendable {
    let id: String
    let by: String
    let film: String
    let r: Double?
    let liked: Flag?
    let likes: Int
    let spoiler: Flag?
    let text: Bi
}

nonisolated struct RawFeedItem: Decodable, Sendable {
    let by: String
    let film: String
    let r: Double
}

nonisolated struct RawCommunity: Decodable, Sendable {
    let members: [String: RawMember]
    let reviews: [RawReview]
    let feed: [String: [RawFeedItem]]
}

nonisolated struct RawProfile: Decodable, Sendable {
    let member: String
    let name: String
    let handle: String
    let city: Bi
    let bio: Bi
    let watched: Int
    let thisYear: Int
    let following: Int
    let followers: Int
}

nonisolated struct RawMark: Decodable, Sendable {
    let w: Flag?
    let l: Flag?
    let r: Double?
    let wl: Flag?
}

nonisolated struct RawDiaryEntry: Decodable, Sendable {
    let id: String
    let film: String
    let date: String
    let tm: String?
    let cut: String?
    let r: Double?
    let l: Flag?
    let rw: Flag?
    let text: Bi?
}

nonisolated struct RawMe: Decodable, Sendable {
    let profile: RawProfile
    let films: [String: RawMark]
    let diary: [RawDiaryEntry]
    let favs: [String]
    let earlier: [String]
}

nonisolated struct RawMemberList: Decodable, Sendable {
    let id: String
    let by: String
    let name: Bi
    let desc: Bi
    let ranked: Bool?
    let items: [String]
    let likes: Int
}

nonisolated struct RawMyList: Decodable, Sendable {
    let id: String
    let name: Bi
    let desc: Bi?
    let ranked: Bool?
    let items: [String]
    let updated: String
}

nonisolated struct RawCatalog: Decodable, Sendable {
    let titles: [RawTitle]
    let genres: [String: String]
    let details: [String: [String: RawDetails]]
    let books: [String: RawBook]
    let cats: [String: [String: RawCategory]]
    let featured: [String: [String]]
    let top: [String: [String]]
    let added: [String: String]
    let popular: [String: [String]]
    let community: RawCommunity
    let me: RawMe
    let memberLists: [RawMemberList]
    let myLists: [RawMyList]
}
