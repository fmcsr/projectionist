import Foundation

// The catalog the app shows, in the interface's language. Built once from Catalog.json; the same rules as the site's
// sample catalog (src/lib/catalog/sample.ts), so a title has the same numbers, lists and similar titles on both.

nonisolated struct Person: Identifiable, Hashable, Sendable {
    /// From the Turkish name, as on the site: "lana-ve-lilly-wachowski".
    let key: String
    let name: String
    var id: String { key }
}

nonisolated struct Member: Hashable, Sendable {
    let id: String
    let name: String
    /// The hue of the member's avatar, 0–360.
    let hue: Double
}

nonisolated struct Title: Identifiable, Hashable, Sendable {
    let id: String
    let kind: Kind
    let name: String
    /// "1982", or a span for a series: "2008–2013".
    let year: String
    let yearValue: Int
    /// The name in capitals, by the title's own language: "EŞKIYA", "JAWS".
    let label: String
    /// Genre keys as in the data (Turkish names).
    let genres: [String]
    let makers: [Person]
    let logline: String
    let aka: [String]
    let palette: Palette
    let hasArt: Bool
    let theme: Theme

    /// How the diary, lists and favorites refer to a title: "movie:jaws".
    var ref: String { "\(kind.rawValue):\(id)" }
    var posterImage: String { "poster-\(id)" }
    var artImage: String? { hasArt ? "art-\(id)" : nil }

    static func == (a: Title, b: Title) -> Bool { a.ref == b.ref }
    func hash(into h: inout Hasher) { h.combine(ref) }
}

nonisolated struct Cut: Identifiable, Hashable, Sendable {
    let id: String
    let year: Int
    let minutes: Int
    let name: String
    let short: String
    var seconds: Double { Double(minutes * 60) }
}

nonisolated struct FactCategory: Hashable, Sendable {
    let key: String
    let label: String
    let up: String
}

nonisolated struct Fact: Identifiable, Hashable, Sendable {
    /// Its place in the book.
    let id: Int
    /// Seconds into the film, by cut.
    let at: [String: Double]
    /// The cuts where it holds as written.
    let holds: [String]
    /// How it differs in the other cuts.
    let note: [String: String]
    let category: FactCategory
    /// The scene heading: "EXT. AMITY BEACH – DAY".
    let slug: String
    let title: String
    /// May contain <i>…</i>.
    let body: String
    let sources: [Source]
    let spoiler: Bool
    let disputed: Bool
    /// Percent of members who knew it.
    let knew: Int

    /// How the fact stands in the cut you watch: told differently (and how), missing, or which cuts it holds in.
    func note(in cut: Cut, of book: FactBook) -> String? {
        if !holds.contains(cut.id) {
            guard at[cut.id] != nil else { return String(localized: "Not in this cut") }
            if let n = note[cut.id] { return String(localized: "Different in this cut: \(n)") }
            return String(localized: "Different in this cut")
        }
        guard book.cuts.count > 1 else { return nil }
        if holds.count == book.cuts.count { return String(localized: "Same in every cut") }
        let names = holds.compactMap { id in book.cuts.first { $0.id == id }?.short }.joined(separator: " · ")
        return String(localized: "Only in \(names)")
    }
}

nonisolated struct FactBook: Hashable, Sendable {
    let cuts: [Cut]
    let facts: [Fact]
    var defaultCut: Cut { cuts[cuts.count - 1] }
    func cut(_ id: String?) -> Cut { cuts.first { $0.id == id } ?? defaultCut }
    /// The facts of a cut in the order they come, with their time.
    func timeline(_ cut: Cut) -> [(fact: Fact, at: Double)] {
        facts.compactMap { f in f.at[cut.id].map { (f, $0) } }.sorted { $0.at < $1.at }
    }
}

nonisolated struct Award: Hashable, Sendable {
    let heading: String
    let big: String
    let small: String
    let gist: String
}

nonisolated struct Details: Sendable {
    let overview: String
    /// Role and names; names may contain <i>…</i>.
    let credits: [(role: String, text: String)]
    let cast: [(person: Person, role: String)]
    let awards: [Award]
}

/// The members' numbers for a title: the average out of 5, ten half-star bins and counts.
nonisolated struct Stats: Hashable, Sendable {
    let average: Double
    let watched: Int
    let reviews: Int
    let lists: Int
    let bins: [Double]
}

nonisolated struct Review: Identifiable, Hashable, Sendable {
    let id: String
    let by: Member
    let rating: Double?
    let liked: Bool
    let likes: Int
    let spoiler: Bool
    let text: String
}

nonisolated struct MemberList: Identifiable, Hashable, Sendable {
    let id: String
    let by: Member
    let name: String
    let desc: String
    let ranked: Bool
    let items: [Title]
    let likes: Int
}

nonisolated struct Home: Sendable {
    struct FriendPick: Identifiable, Hashable, Sendable {
        let title: Title
        let by: Member
        let rating: Double
        var id: String { "\(by.id):\(title.ref)" }
    }
    struct Ranked: Identifiable, Hashable, Sendable {
        let rank: Int
        let title: Title
        let score: Double
        var id: String { title.ref }
    }
    struct Spotlight: Identifiable, Hashable, Sendable {
        let id: String
        let name: String
        let titles: [Title]
    }
    let featured: [Title]
    let popular: [Title]
    let friends: [FriendPick]
    let added: [Title]
    let top: [Ranked]
    let spotlight: [Spotlight]
}

nonisolated final class Catalog: Sendable {
    static let shared = Catalog()

    let raw: RawCatalog
    let titles: [Title]
    private let byID: [String: Title]
    private let top: Set<String>
    private let rankAverage: [String: Double]

    init() {
        let url = Bundle.main.url(forResource: "Catalog", withExtension: "json")!
        // The catalog ships with the app; failing to read it is a build error, not something to recover from.
        raw = try! JSONDecoder().decode(RawCatalog.self, from: Data(contentsOf: url))
        let lang = Lang.current
        titles = raw.titles.map { x in
            let upper = Locale(identifier: x.tr == true ? "tr_TR" : "en_US")
            let names = (lang == .en ? (x.d_en ?? x.d) : x.d)?.components(separatedBy: ", ") ?? []
            let keys = x.d?.components(separatedBy: ", ") ?? []
            return Title(
                id: x.id,
                kind: x.kind,
                name: x.t,
                year: x.ys ?? String(x.y),
                yearValue: x.y,
                label: x.t.uppercased(with: upper),
                genres: x.g,
                makers: keys.enumerated().map { i, k in Person(key: Fold.slug(k), name: i < names.count ? names[i] : k) },
                logline: x.log.text,
                aka: x.aka ?? [],
                palette: x.pal,
                hasArt: x.art,
                theme: Theme(accent: x.pal.accent, others: [x.pal.ink, x.pal.tint, x.pal.fg])
            )
        }
        byID = Dictionary(uniqueKeysWithValues: titles.map { ($0.id, $0) })
        let topMovies = raw.top["movie"] ?? [], topSeries = raw.top["tv"] ?? []
        top = Set(topMovies + topSeries)
        var avg: [String: Double] = [:]
        for (i, id) in topMovies.enumerated() { avg[id] = 4.62 - Double(i) * 0.035 }
        for (i, id) in topSeries.enumerated() { avg[id] = 4.66 - Double(i) * 0.035 }
        rankAverage = avg
    }

    func title(id: String) -> Title? { byID[id] }

    /// "movie:jaws" → Jaws.
    func title(ref: String) -> Title? {
        guard let i = ref.firstIndex(of: ":") else { return nil }
        let t = byID[String(ref[ref.index(after: i)...])]
        return t?.kind.rawValue == String(ref[..<i]) ? t : nil
    }

    func genreName(_ key: String) -> String { Lang.current == .tr ? key : (raw.genres[key] ?? key) }

    func member(_ id: String) -> Member {
        let m = raw.community.members[id]
        return Member(id: id, name: m?.name ?? id, hue: m?.h ?? 0)
    }

    // MARK: Home

    private static let spotlightGenres: [Kind: [String]] = [
        .movie: ["Korku", "Bilim kurgu", "Dram", "Suç", "Komedi"],
        .tv: ["Dram", "Suç", "Gizem", "Komedi", "Korku"],
    ]

    private func rank(_ t: Title) -> Int { raw.popular[t.kind.rawValue]?.firstIndex(of: t.id) ?? 99 }
    private func titles(_ ids: [String]?) -> [Title] { (ids ?? []).compactMap { byID[$0] } }

    func home(_ kind: Kind) -> Home {
        let k = kind.rawValue
        var dated: [(title: Title, day: String)] = []
        for (id, day) in raw.added {
            if let t = byID[id], t.kind == kind { dated.append((t, day)) }
        }
        let added = dated.sorted { a, b in a.day != b.day ? a.day > b.day : a.title.id < b.title.id }.map(\.title)
        let spotlight = (Self.spotlightGenres[kind] ?? []).map { g in
            Home.Spotlight(
                id: Fold.slug(g),
                name: genreName(g),
                titles: Array(titles.filter { $0.kind == kind && $0.genres.contains(g) }.stableSorted { rank($0) < rank($1) }.prefix(10))
            )
        }
        return Home(
            featured: titles(raw.featured[k]),
            popular: titles(raw.popular[k]),
            friends: (raw.community.feed[k] ?? []).compactMap { x in byID[x.film].map { Home.FriendPick(title: $0, by: member(x.by), rating: x.r) } },
            added: added,
            top: titles(raw.top[k]).prefix(10).enumerated().map { i, t in Home.Ranked(rank: i + 1, title: t, score: stats(t).average) },
            spotlight: spotlight
        )
    }

    // MARK: A title

    func book(_ t: Title) -> FactBook? {
        guard let b = raw.books[t.id] else { return nil }
        let cats = raw.cats
        return FactBook(
            cuts: b.versions.map { Cut(id: $0.id, year: $0.year, minutes: $0.min, name: $0.name.text, short: $0.short.text) },
            facts: b.facts.enumerated().map { i, f in
                let c = cats[f.cat]?[Lang.current.rawValue]
                return Fact(
                    id: i,
                    at: f.at,
                    holds: f.holds ?? Array(f.at.keys),
                    note: (f.note ?? [:]).mapValues(\.text),
                    category: FactCategory(key: f.cat, label: c?.label ?? f.cat, up: c?.up ?? f.cat.uppercased()),
                    slug: f.slug.text,
                    title: f.title.text,
                    body: f.body.text,
                    sources: f.src.list,
                    spoiler: f.spoiler?.on ?? false,
                    disputed: f.disputed?.on ?? false,
                    knew: f.knew
                )
            }
        )
    }

    func factCount(_ t: Title) -> Int { raw.books[t.id]?.facts.count ?? 0 }

    func details(_ t: Title) -> Details? {
        guard let d = raw.details[t.id]?[Lang.current.rawValue] else { return nil }
        return Details(
            overview: d.summary,
            credits: d.credits.compactMap { $0.count == 2 ? ($0[0], $0[1]) : nil },
            cast: d.cast.compactMap { row in
                guard let name = row.first?.text else { return nil }
                return (Person(key: Fold.slug(name), name: name), row.count > 1 ? row[1].text : "")
            },
            awards: (d.awards ?? []).map { Award(heading: $0.k, big: $0.big, small: $0.small, gist: $0.gist) }
        )
    }

    func overview(_ t: Title) -> String { details(t)?.overview ?? t.logline }

    /// The runtime of the longest-known cut, for titles with facts.
    func runtime(_ t: Title) -> Int? { raw.books[t.id]?.versions.last?.min }

    func similar(_ t: Title) -> [Title] {
        Array(
            titles.filter { $0.id != t.id && $0.kind == t.kind && $0.genres.contains(where: t.genres.contains) }
                .stableSorted { rank($0) != rank($1) ? rank($0) < rank($1) : $0.yearValue > $1.yearValue }
                .prefix(6)
        )
    }

    func reviews(_ t: Title) -> [Review] {
        raw.community.reviews.filter { $0.film == t.id }.stableSorted { $0.likes > $1.likes }.map {
            Review(id: $0.id, by: member($0.by), rating: $0.r, liked: $0.liked?.on ?? false, likes: $0.likes, spoiler: $0.spoiler?.on ?? false, text: $0.text.text)
        }
    }

    /// The members' numbers, drawn from a seed made of the title's id so they are the same on every visit and on the
    /// site. The top lists take the highest averages in their order; other titles land between 3 and 4.6.
    func stats(_ t: Title) -> Stats {
        var seed = Int64(Self.hash(t.id) % 2_147_483_000) + 1
        func r() -> Double {
            seed = (seed * 16807) % 2_147_483_647
            return Double(seed) / 2_147_483_647
        }
        let isTop = top.contains(t.id)
        let average = rankAverage[t.id] ?? min(4.6, 3.05 + r() * 1.2 + (isTop ? 0.4 : 0))
        let watched = (exp(10.2 + r() * 3.6 + (isTop ? 0.8 : 0))).rounded()
        let bins = (0..<10).map { i -> Double in
            let d = Double(i + 1) / 2 - average
            return exp(-(d * d) / 0.62) * (0.9 + r() * 0.2)
        }
        let reviews = (watched * (0.05 + r() * 0.05)).rounded()
        let lists = (watched * (0.02 + r() * 0.03)).rounded()
        return Stats(average: average, watched: Int(watched), reviews: Int(reviews), lists: Int(lists), bins: bins)
    }

    /// FNV-1a over UTF-16, as the site computes it.
    private static func hash(_ s: String) -> UInt32 {
        var h: UInt32 = 2_166_136_261
        for u in s.utf16 {
            h ^= UInt32(u)
            h = h &* 16_777_619
        }
        return h
    }

    // MARK: Lists, people, search

    var memberLists: [MemberList] {
        raw.memberLists.stableSorted { $0.likes > $1.likes }.map {
            MemberList(id: $0.id, by: member($0.by), name: $0.name.text, desc: $0.desc.text, ranked: $0.ranked ?? false, items: titles($0.items), likes: $0.likes)
        }
    }

    func memberList(_ id: String) -> MemberList? { memberLists.first { $0.id == id } }

    func lists(with t: Title) -> [MemberList] { memberLists.filter { $0.items.contains(t) } }

    /// Titles a person directed or created, or played in (for titles with full credits).
    func person(_ key: String) -> (person: Person, titles: [Title])? {
        var found: Person?
        var known: [Title] = []
        for t in titles {
            let maker = t.makers.first { $0.key == key }
            let cast = details(t)?.cast.first { $0.person.key == key }?.person
            if let p = maker ?? cast {
                found = found ?? p
                known.append(t)
            }
        }
        return found.map { ($0, known) }
    }

    func search(_ query: String) -> (titles: [Title], people: [(person: Person, known: String)]) {
        guard !query.trimmingCharacters(in: .whitespaces).isEmpty else { return ([], []) }
        let found = titles.filter { t in ([t.name] + t.aka).contains { Fold.matches($0, query) } }
        var people: [String: (person: Person, known: String)] = [:]
        var order: [String] = []
        for t in titles {
            for p in t.makers where Fold.matches(p.name, query) {
                if let prev = people[p.key] {
                    people[p.key] = (p, "\(prev.known), \(t.name)")
                } else {
                    people[p.key] = (p, t.name)
                    order.append(p.key)
                }
            }
        }
        return (Array(found.prefix(24)), order.prefix(12).compactMap { people[$0] })
    }

    /// Short names of the cuts, for the diary: "Final", "Theatrical".
    func cutName(_ ref: String, _ cut: String?) -> String? {
        guard let cut, let t = title(ref: ref), let b = raw.books[t.id] else { return nil }
        return b.versions.first { $0.id == cut }?.short.text
    }
}

nonisolated enum Fold {
    private static let turkish: [Character: Character] = ["ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u"]

    /// For searches typed without Turkish letters: "eskiya" finds "Eşkıya".
    static func fold(_ s: String) -> String {
        String(s.lowercased(with: Locale(identifier: "tr_TR")).map { turkish[$0] ?? $0 })
            .folding(options: .diacriticInsensitive, locale: nil)
    }

    static func slug(_ s: String) -> String {
        fold(s).split { !($0.isASCII && ($0.isLetter || $0.isNumber)) }.joined(separator: "-")
    }

    private static func words(_ s: String) -> [String] {
        fold(s).split { !($0.isLetter || $0.isNumber) }.map(String.init)
    }

    /// Every word of the query starts a word of the name: "dun" finds Dune but not "Beş Ordunun Savaşı". The name
    /// without punctuation counts as a word too: "gora" finds "G.O.R.A.".
    static func matches(_ name: String, _ query: String) -> Bool {
        var w = words(name)
        w.append(w.joined())
        let q = words(query)
        return !q.isEmpty && q.allSatisfy { x in w.contains { $0.hasPrefix(x) } }
    }
}

extension Sequence {
    /// Sorting that keeps the original order of equal elements, as JavaScript's sort does.
    nonisolated func stableSorted(by less: (Element, Element) -> Bool) -> [Element] {
        enumerated().sorted { a, b in less(a.element, b.element) || (!less(b.element, a.element) && a.offset < b.offset) }.map(\.element)
    }
}
