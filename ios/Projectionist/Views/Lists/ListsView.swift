import SwiftData
import SwiftUI

/// Lists, as on Letterboxd: yours, which you make and reorder, and the members' popular ones.
struct ListsView: View {
    @Query(sort: \UserList.updated, order: .reverse) private var mine: [UserList]
    @State private var creating = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 30) {
                VStack(alignment: .leading, spacing: 14) {
                    SectionHead(title: String(localized: "Your lists"), code: "▸ 01L")
                    if mine.isEmpty {
                        Text("You have no lists yet. Create your first; “Add to list” on title pages fills it too.")
                            .font(.subheadline)
                            .foregroundStyle(Color.text2)
                    }
                    ForEach(mine) { l in
                        NavigationLink(value: Route.myList(l.id)) {
                            ListRow(name: l.displayName, by: nil, count: l.items.count, posters: l.titles, ranked: l.ranked)
                        }
                        .buttonStyle(.plain)
                    }
                }
                VStack(alignment: .leading, spacing: 14) {
                    SectionHead(title: String(localized: "Popular lists"), code: "▸ 02L")
                    ForEach(Catalog.shared.memberLists) { l in
                        NavigationLink(value: Route.memberList(l.id)) {
                            ListRow(name: l.name, by: l.by.name, count: l.items.count, posters: l.items, ranked: l.ranked, likes: l.likes)
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
            .padding(20)
        }
        .background { Glow(theme: .neutral, height: 380) }
        .navigationTitle("Lists")
        .toolbarTitleDisplayMode(.inlineLarge)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button("New list", systemImage: "plus") { creating = true }
            }
        }
        .sheet(isPresented: $creating) { ListEditor(list: nil) }
    }
}

/// A list's card: five posters fanned out, its name, who made it and how many titles it has.
struct ListRow: View {
    let name: String
    let by: String?
    let count: Int
    let posters: [Title]
    var ranked = false
    var likes: Int?

    var body: some View {
        HStack(spacing: 16) {
            ZStack(alignment: .leading) {
                ForEach(Array(posters.prefix(5).enumerated().reversed()), id: \.offset) { i, t in
                    PosterImage(title: t, corner: 4)
                        .frame(width: 52)
                        .shadow(color: .black.opacity(0.6), radius: 6, x: 3)
                        .offset(x: CGFloat(i) * 20)
                }
                if posters.isEmpty {
                    RoundedRectangle(cornerRadius: 4).fill(.white.opacity(0.06)).frame(width: 52, height: 78)
                }
            }
            .frame(width: 140, alignment: .leading)
            VStack(alignment: .leading, spacing: 5) {
                Text(name).font(.headline).lineLimit(2)
                HStack(spacing: 6) {
                    if let by { Text(by) }
                    Text("\(count) titles")
                    if ranked { Text("Ranked") }
                }
                .font(.mono(.caption2))
                .foregroundStyle(Color.text2)
                if let likes {
                    Label(likes.compact, systemImage: "heart.fill")
                        .font(.caption2)
                        .foregroundStyle(Color.text3)
                }
            }
            Spacer(minLength: 0)
        }
        .padding(14)
        .background(.white.opacity(0.04), in: .rect(cornerRadius: 18))
        .contentShape(.rect)
        .accessibilityElement(children: .combine)
    }
}

/// A member's list: read only, numbered when ranked.
struct MemberListView: View {
    let id: String

    var body: some View {
        if let l = Catalog.shared.memberList(id) {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    HStack(spacing: 10) {
                        Avatar(name: l.by.name, hue: l.by.hue, size: 30)
                        Text(l.by.name).font(.subheadline.weight(.semibold))
                        Spacer()
                        Label(l.likes.compact, systemImage: "heart.fill").font(.footnote).foregroundStyle(Color.text2)
                    }
                    Text(l.desc).font(.body).foregroundStyle(.white.opacity(0.85))
                    PosterGrid(titles: l.items, ranked: l.ranked, source: "list-\(l.id)")
                }
                .padding(20)
            }
            .background { Glow(theme: l.items.first?.theme ?? .neutral, height: 420) }
            .navigationTitle(l.name)
            .toolbarTitleDisplayMode(.inlineLarge)
        }
    }
}

/// Posters in a grid, numbered for ranked lists.
struct PosterGrid: View {
    let titles: [Title]
    var ranked = false
    let source: String

    var body: some View {
        LazyVGrid(columns: [GridItem(.adaptive(minimum: 98, maximum: 140), spacing: 14, alignment: .top)], spacing: 18) {
            ForEach(Array(titles.enumerated()), id: \.element.ref) { i, t in
                TitleLink(title: t, source: "\(source):\(t.id)") {
                    VStack(alignment: .leading, spacing: 6) {
                        PosterImage(title: t)
                            .overlay(alignment: .topLeading) {
                                if ranked {
                                    Text("\(i + 1)")
                                        .font(.mono(.caption, weight: .bold))
                                        .padding(.horizontal, 7)
                                        .padding(.vertical, 3)
                                        .glassEffect(.regular, in: .capsule)
                                        .padding(5)
                                }
                            }
                        Text(t.label).font(.mono(.caption2)).foregroundStyle(Color.text2).lineLimit(1)
                    }
                }
            }
        }
    }
}

/// One of your lists. In editing, drag titles to reorder them (iOS 27's reorderable containers) or take them out.
struct MyListView: View {
    let id: String
    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss
    @Environment(AppModel.self) private var app
    @Query private var found: [UserList]
    @State private var editing = false
    @State private var adding = false
    @State private var renaming = false
    @State private var askDelete = false

    init(id: String) {
        self.id = id
        _found = Query(filter: #Predicate<UserList> { $0.id == id })
    }

    var body: some View {
        if let list = found.first {
            content(list)
        } else {
            ContentUnavailableView("This list could not be found.", systemImage: "rectangle.stack")
        }
    }

    private func content(_ list: UserList) -> some View {
        let titles = list.titles
        return ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                if !list.displayDesc.isEmpty {
                    Text(list.displayDesc).font(.body).foregroundStyle(.white.opacity(0.85))
                }
                Text("\(titles.count) titles\(list.ranked ? " · \(String(localized: "Ranked"))" : "")")
                    .font(.mono(.caption))
                    .foregroundStyle(Color.text2)
                if titles.isEmpty {
                    Text("This list is empty. Start with “Add a title”.")
                        .font(.subheadline)
                        .foregroundStyle(Color.text2)
                }
                if editing {
                    VStack(spacing: 8) {
                        ForEach(titles) { t in
                            HStack(spacing: 12) {
                                Image(systemName: "line.3.horizontal").foregroundStyle(Color.text3)
                                PosterImage(title: t, corner: 3).frame(width: 34)
                                Text(t.name).font(.body.weight(.semibold))
                                Spacer()
                                Button {
                                    withAnimation(.smooth) { remove(t, from: list) }
                                } label: {
                                    Label("Remove \(t.name) from the list", systemImage: "minus.circle.fill").labelStyle(.iconOnly).foregroundStyle(.red)
                                }
                                .buttonStyle(.plain)
                            }
                            .padding(10)
                            .background(.white.opacity(0.05), in: .rect(cornerRadius: 12))
                        }
                        .reorderable()
                    }
                    .reorderContainer(for: Title.self) { difference in
                        move(difference, in: list)
                    }
                } else {
                    PosterGrid(titles: titles, ranked: list.ranked, source: "mine-\(list.id)")
                }
            }
            .padding(20)
        }
        .background { Glow(theme: titles.first?.theme ?? .neutral, height: 420) }
        .navigationTitle(list.displayName)
        .toolbarTitleDisplayMode(.inlineLarge)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button(editing ? "Done" : "Edit") { withAnimation(.smooth) { editing.toggle() } }
            }
            ToolbarOverflowMenu {
                Button("Add a title", systemImage: "plus") { adding = true }
                Button("Edit list", systemImage: "pencil") { renaming = true }
                Button("Delete list", systemImage: "trash", role: .destructive) { askDelete = true }
            }
        }
        .confirmationDialog("Delete this list? This cannot be undone.", isPresented: $askDelete, titleVisibility: .visible) {
            Button("Delete list", role: .destructive) {
                context.delete(list)
                app.say(String(localized: "List deleted."))
                dismiss()
            }
        }
        .sheet(isPresented: $adding) {
            NavigationStack {
                TitlePicker { t in
                    if !list.items.contains(t.ref) { list.items.append(t.ref) }
                    list.updated = .now
                    adding = false
                }
                .toolbar {
                    ToolbarItem(placement: .cancellationAction) { Button("Cancel", systemImage: "xmark", role: .cancel) { adding = false } }
                }
            }
        }
        .sheet(isPresented: $renaming) { ListEditor(list: list) }
    }

    private func remove(_ t: Title, from list: UserList) {
        list.items.removeAll { $0 == t.ref }
        list.updated = .now
    }

    /// Applies a drag in the editor: the moved titles go before the destination, or to the end.
    private func move(_ difference: ReorderDifference<Title.ID, ReorderableSingleCollectionIdentifier>, in list: UserList) {
        var titles = list.titles
        let moving = titles.filter { difference.sources.contains($0.id) }
        titles.removeAll { difference.sources.contains($0.id) }
        switch difference.destination.position {
        case .before(let id):
            let i = titles.firstIndex { $0.id == id } ?? titles.endIndex
            titles.insert(contentsOf: moving, at: i)
        case .end:
            titles.append(contentsOf: moving)
        }
        withAnimation(.smooth) {
            list.items = titles.map(\.ref)
            list.updated = .now
        }
    }
}

/// Making a list or changing one: its name, a note and whether it is ranked.
struct ListEditor: View {
    let list: UserList?
    var firstItem: String?
    @Environment(\.dismiss) private var dismiss
    @Environment(\.modelContext) private var context
    @Environment(AppModel.self) private var app
    @State private var name = ""
    @State private var desc = ""
    @State private var ranked = false
    @FocusState private var focused: Bool

    var body: some View {
        NavigationStack {
            Form {
                TextField("List name", text: $name).focused($focused)
                TextField("What is this list about? (Optional)", text: $desc, axis: .vertical).lineLimit(2...6)
                Toggle("Ranked list", isOn: $ranked)
            }
            .scrollContentBackground(.hidden)
            .background(Color.base)
            .navigationTitle(list == nil ? "New list" : "Edit list")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel", systemImage: "xmark", role: .cancel) { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button(list == nil ? "Create" : "Save", systemImage: "checkmark", role: .confirm) { save() }
                        .disabled(list == nil && name.trimmingCharacters(in: .whitespaces).isEmpty)
                }
            }
        }
        .presentationDetents([.medium, .large])
        .onAppear {
            if let list {
                name = list.displayName
                desc = list.displayDesc
                ranked = list.ranked
            }
            focused = list == nil
        }
    }

    private func save() {
        let n = name.trimmingCharacters(in: .whitespaces)
        if let list {
            list.name = n
            list.desc = desc
            list.ranked = ranked
            list.seedID = nil
            list.updated = .now
        } else {
            context.insert(UserList(name: n, desc: desc, ranked: ranked, items: firstItem.map { [$0] } ?? []))
            app.say(String(localized: "Created “\(n)”."))
        }
        dismiss()
    }
}
