import Foundation
import SwiftData

/// A first launch starts with the sample member's diary, ratings, favorites and lists, as a first visit to the site
/// does, so every screen has something to show until accounts arrive.
@MainActor enum Seed {
    private static let key = "seeded.v1"

    static func runIfNeeded(_ context: ModelContext) {
        guard !UserDefaults.standard.bool(forKey: key) else { return }
        let catalog = Catalog.shared
        let me = catalog.raw.me
        let ref = { (id: String) in catalog.title(id: id)?.ref }

        // What the member did with each title; titles watched before the diary are watched too.
        var marks: [String: TitleMark] = [:]
        func mark(_ r: String) -> TitleMark {
            if let m = marks[r] { return m }
            let m = TitleMark(ref: r)
            marks[r] = m
            context.insert(m)
            return m
        }
        let older = Date.now.addingTimeInterval(-86_400 * 120)
        for (id, s) in me.films {
            guard let r = ref(id) else { continue }
            let m = mark(r)
            m.watched = s.w?.on ?? false
            m.rating = s.r
            if s.l?.on == true { m.likedAt = older }
            if s.wl?.on == true { m.watchlistedAt = older }
        }
        for id in me.earlier {
            guard let r = ref(id) else { continue }
            mark(r).watched = true
        }

        let days = DateFormatter()
        days.dateFormat = "yyyy-MM-dd"
        days.locale = Locale(identifier: "en_US_POSIX")
        for e in me.diary {
            guard let r = ref(e.film), let day = days.date(from: e.date) else { continue }
            context.insert(DiaryEntry(id: e.id, ref: r, day: Calendar.current.date(bySettingHour: 12, minute: 0, second: 0, of: day) ?? day, time: e.tm, cut: e.cut, rating: e.r, liked: e.l?.on ?? false, rewatch: e.rw?.on ?? false, review: e.text?.text, seedID: e.id))
        }

        for l in catalog.raw.myLists {
            let date = days.date(from: l.updated) ?? .now
            context.insert(UserList(id: l.id, name: l.name.text, desc: l.desc?.text ?? "", ranked: l.ranked ?? false, items: l.items.compactMap(ref), seedID: l.id, date: date))
        }

        let p = me.profile
        let listed = marks.values.filter(\.watched).count
        context.insert(Profile(
            name: p.name,
            handle: p.handle,
            city: p.city.text,
            bio: p.bio.text,
            hue: catalog.member(p.member).hue,
            watchedBefore: max(0, p.watched - listed),
            thisYear: p.thisYear,
            following: p.following,
            followers: p.followers,
            favorites: me.favs.compactMap(ref),
            seeded: true
        ))

        try? context.save()
        UserDefaults.standard.set(true, forKey: key)
    }
}
