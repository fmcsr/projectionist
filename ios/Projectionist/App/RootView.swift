import SwiftUI

/// Apple TV's arrangement: a tab bar on iPhone that turns into a sidebar where there is room. Logging is the
/// prominent tab; search sits apart. A watch-along in progress rides above the tab bar as its accessory.
struct RootView: View {
    @Environment(AppModel.self) private var app
    @Environment(WatchCenter.self) private var watch
    @Environment(\.horizontalSizeClass) private var sizeClass

    var body: some View {
        @Bindable var app = app
        TabView(selection: $app.tab) {
            Tab("Home", systemImage: "house.fill", value: AppTab.home) {
                TabStack(tab: .home) { HomeView() }
            }
            Tab("Diary", systemImage: "book.closed.fill", value: AppTab.diary) {
                TabStack(tab: .diary) { DiaryView() }
            }
            // As on the site: lists sit in the sidebar where there is room; on the phone they open from the profile
            // and the home page.
            if sizeClass == .regular {
                Tab("Lists", systemImage: "rectangle.stack.fill", value: AppTab.lists) {
                    TabStack(tab: .lists) { ListsView() }
                }
            }
            Tab("Profile", systemImage: "person.crop.circle.fill", value: AppTab.profile) {
                TabStack(tab: .profile) { ProfileView() }
            }
            Tab("Log", systemImage: "plus", value: AppTab.log, role: .prominent) {
                Color.base
            }
            Tab("Search", systemImage: "magnifyingglass", value: AppTab.search, role: .search) {
                TabStack(tab: .search) { SearchView() }
            }
        }
        .tabViewStyle(.sidebarAdaptable)
        .tabBarMinimizeBehavior(.onScrollDown)
        .tabViewBottomAccessory(isEnabled: watch.current != nil) {
            WatchAccessory()
        }
        .onChange(of: app.tab) { old, new in
            // The prominent tab is an action: it opens the log sheet and leaves you where you were.
            if new == .log {
                app.tab = old == .log ? .home : old
                app.log = LogRequest()
            }
        }
        .sheet(item: $app.log) { request in
            LogSheet(request: request)
        }
        .fullScreenCover(isPresented: Binding { app.watching != nil } set: { if !$0 { app.watching = nil } }) {
            if let ref = app.watching {
                WatchAlongView(ref: ref)
            }
        }
        .overlay(alignment: .top) {
            if let message = app.toast {
                Text(message)
                    .font(.subheadline.weight(.medium))
                    .padding(.horizontal, 18)
                    .padding(.vertical, 12)
                    .glassEffect(.regular, in: .capsule)
                    .padding(.top, 8)
                    .transition(.move(edge: .top).combined(with: .opacity))
                    .accessibilityAddTraits(.isStaticText)
            }
        }
    }
}

/// One tab's navigation stack, with the destinations every tab shares and a namespace for zoom transitions.
struct TabStack<Root: View>: View {
    let tab: AppTab
    @ViewBuilder var root: Root
    @Environment(AppModel.self) private var app
    @Namespace private var zoom

    var body: some View {
        NavigationStack(path: app.path(tab)) {
            root
                .navigationDestination(for: Route.self) { route in
                    destination(route)
                }
        }
        .environment(\.zoom, zoom)
    }

    @ViewBuilder private func destination(_ route: Route) -> some View {
        switch route {
        case .title(let ref, let from):
            TitleView(ref: ref)
                .navigationTransition(from.map { AnyNavigationTransition(.zoom(sourceID: $0, in: zoom)) } ?? AnyNavigationTransition(.automatic))
        case .person(let key):
            PersonView(key: key)
        case .memberList(let id):
            MemberListView(id: id)
        case .myList(let id):
            MyListView(id: id)
        case .lists:
            ListsView()
        }
    }
}

/// The watch-along in progress, above the tab bar: the film, where it is, play and pause. Tapping it opens the
/// watch-along again.
struct WatchAccessory: View {
    @Environment(WatchCenter.self) private var watch
    @Environment(AppModel.self) private var app
    @Environment(\.tabViewBottomAccessoryPlacement) private var placement

    var body: some View {
        if let ref = watch.current, let film = watch.film(ref) {
            TimelineView(.periodic(from: .now, by: 1)) { context in
                let at = watch.position(ref, at: context.date)
                let playing = watch.isPlaying(ref, at: context.date)
                let cut = film.book.cut(watch.clock(ref).cut)
                let latest = film.book.timeline(cut).last { $0.at <= at }
                HStack(spacing: 10) {
                    PosterImage(title: film.title, corner: 3)
                        .frame(width: placement == .inline ? 18 : 24)
                    VStack(alignment: .leading, spacing: 1) {
                        Text(latest?.fact.title ?? film.title.name)
                            .font(.footnote.weight(.semibold))
                            .lineLimit(1)
                        Text("\(Timecode.string(at)) · \(film.title.name)")
                            .font(.mono(.caption2))
                            .foregroundStyle(.secondary)
                            .lineLimit(1)
                    }
                    Spacer(minLength: 4)
                    Button {
                        watch.toggle(ref)
                    } label: {
                        Label(playing ? "Pause" : "Resume", systemImage: playing ? "pause.fill" : "play.fill")
                            .labelStyle(.iconOnly)
                            .contentTransition(.symbolEffect(.replace))
                            .frame(width: 30, height: 30)
                    }
                    if placement != .inline {
                        Button {
                            watch.close(ref)
                        } label: {
                            Label("Close watch-along", systemImage: "xmark")
                                .labelStyle(.iconOnly)
                                .frame(width: 30, height: 30)
                        }
                    }
                }
                .padding(.horizontal, 14)
                .contentShape(.rect)
                .onTapGesture { app.watching = ref }
                .accessibilityAction(named: Text("Open watch-along")) { app.watching = ref }
            }
            .buttonStyle(.plain)
        }
    }
}
