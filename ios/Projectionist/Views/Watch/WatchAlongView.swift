import SwiftUI
import UIKit

/// Watch-along: start it the moment the film starts, and each fact arrives as its moment comes — here, as a
/// notification when the phone is locked, and on the Live Activity. The clock lives in WatchCenter, so it keeps time
/// while this screen is closed. On a foldable iPhone the fact and the controls take a half each: side by side when
/// open, above and below the fold when it stands half open on the table.
struct WatchAlongView: View {
    let ref: String
    @Environment(WatchCenter.self) private var watch
    @Environment(AppModel.self) private var app
    @Environment(\.dismiss) private var dismiss
    @State private var drag: Double?
    @State private var shown = 0
    /// Half open, standing on the table (a foldable iPhone, iOS 27.1).
    @State private var tabletop = false
    @State private var width: CGFloat = 0

    var body: some View {
        if let film = watch.film(ref) {
            content(film.title, film.book)
        }
    }

    private func content(_ title: Title, _ book: FactBook) -> some View {
        let clock = watch.clock(ref, preferredCut: UserDefaults.standard.string(forKey: "cut.\(ref)"))
        let cut = book.cut(clock.cut)
        let timeline = book.timeline(cut)
        return ZStack {
            Glow(theme: title.theme, height: 760)
                .opacity(watch.dim ? 0.25 : 1)
            Group {
                if #available(iOS 27.1, *), tabletop {
                    // Half open on the table: the fact above the fold, the controls below it.
                    ArrangementView {
                        feed(title, book, cut, timeline)
                    } secondary: {
                        controls(title, book, cut, timeline, compact: true)
                    }
                    .arrangementViewStyle(.split.axes(.vertical))
                } else if #available(iOS 27.1, *), width >= 640 {
                    // Open, or any wide window: the clock beside the facts.
                    ArrangementView {
                        ScrollView { controls(title, book, cut, timeline, compact: false).padding(.vertical, 24) }
                    } secondary: {
                        feed(title, book, cut, timeline)
                    }
                    .arrangementViewStyle(.split.axes(.horizontal))
                } else if width >= 640 {
                    HStack(spacing: 0) {
                        ScrollView { controls(title, book, cut, timeline, compact: false).padding(.vertical, 24) }
                        feed(title, book, cut, timeline)
                    }
                } else {
                    ScrollView {
                        VStack(spacing: 28) {
                            controls(title, book, cut, timeline, compact: false)
                            feedStack(title, book, cut, timeline)
                        }
                        .padding(.vertical, 12)
                    }
                    .scrollIndicators(.hidden)
                }
            }
            .safeAreaInset(edge: .top) { topBar(title, book, cut) }
            .brightness(watch.dim ? -0.32 : 0)
        }
        .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { width = $0 }
        .modifier(HingeWatcher(tabletop: $tabletop))
        .environment(\.theme, title.theme)
        .tint(title.theme.signal)
        .preferredColorScheme(.dark)
        .statusBarHidden(watch.dim)
        .persistentSystemOverlays(watch.dim ? .hidden : .automatic)
        .onAppear {
            shown = timeline.filter { $0.at <= watch.position(ref) }.count
            UIApplication.shared.isIdleTimerDisabled = true
        }
        .onDisappear { UIApplication.shared.isIdleTimerDisabled = false }
        .sensoryFeedback(.impact(weight: .heavy, intensity: 1), trigger: shown) { old, new in
            watch.buzz && new > old && watch.isPlaying(ref)
        }
    }

    // MARK: Top bar

    private func topBar(_ title: Title, _ book: FactBook, _ cut: Cut) -> some View {
        HStack(spacing: 12) {
            Button {
                dismiss()
            } label: {
                Label("Leave watch-along", systemImage: "chevron.down")
                    .labelStyle(.iconOnly)
                    .font(.headline)
                    .frame(width: 32, height: 32)
            }
            .buttonStyle(.glass)
            .buttonBorderShape(.circle)
            VStack(spacing: 2) {
                Text(title.name).font(.headline).lineLimit(1)
                Text("\(String(localized: "WATCH-ALONG")) · \(cut.short.uppercased(with: Lang.current.locale))")
                    .font(.mono(.caption2))
                    .tracking(1.4)
                    .foregroundStyle(Color.text2)
            }
            .frame(maxWidth: .infinity)
            Menu {
                if book.cuts.count > 1 {
                    Picker("Cut", selection: Binding { cut.id } set: { watch.setCut(ref, $0) }) {
                        ForEach(book.cuts) { c in Text(verbatim: "\(c.name) · \(c.year)").tag(c.id) }
                    }
                }
                Toggle("Dark room", systemImage: "moon", isOn: Binding { watch.dim } set: { watch.dim = $0 })
                Toggle("Vibrate", systemImage: "iphone.radiowaves.left.and.right", isOn: Binding { watch.buzz } set: { watch.buzz = $0 })
                Divider()
                Button("End watch-along", systemImage: "stop.fill", role: .destructive) {
                    watch.close(ref)
                    dismiss()
                }
            } label: {
                Label("Options", systemImage: "ellipsis")
                    .labelStyle(.iconOnly)
                    .font(.headline)
                    .frame(width: 32, height: 32)
            }
            .buttonStyle(.glass)
            .buttonBorderShape(.circle)
        }
        .padding(.horizontal, 16)
        .padding(.top, 6)
    }

    // MARK: Clock and controls

    private func controls(_ title: Title, _ book: FactBook, _ cut: Cut, _ timeline: [(fact: Fact, at: Double)], compact: Bool) -> some View {
        TimelineView(.periodic(from: .now, by: 0.25)) { context in
            let live = watch.position(ref, at: context.date)
            let at = drag ?? live
            let playing = watch.isPlaying(ref, at: context.date)
            let next = timeline.first { $0.at > at }
            let over = at >= cut.seconds
            VStack(spacing: compact ? 14 : 22) {
                VStack(spacing: 6) {
                    Text(Timecode.string(at))
                        .font(.system(size: compact ? 54 : 68, weight: .semibold, design: .monospaced))
                        .monospacedDigit()
                        .contentTransition(.numericText(value: at))
                        .minimumScaleFactor(0.6)
                        .lineLimit(1)
                        .accessibilityLabel(Text("Position in the film"))
                        .accessibilityValue(Text(Timecode.string(at)))
                    Group {
                        if over {
                            Text("That’s the film. How was it?")
                        } else if let next {
                            Text("Next fact in \(Timecode.string(next.at - at)) · at \(Timecode.string(next.at))")
                        } else {
                            Text("Every fact for this cut is in")
                        }
                    }
                    .font(.mono(.footnote))
                    .foregroundStyle(Color.text2)
                }
                Scrubber(cut: cut, timeline: timeline, position: at) { value in
                    drag = value
                } commit: { value in
                    watch.seek(ref, to: value)
                    drag = nil
                }
                PlayControls(playing: playing, started: at > 0 || playing, over: over) { action in
                    switch action {
                    case .toggle: over ? watch.play(ref) : watch.toggle(ref)
                    case .nudge(let s): watch.nudge(ref, by: s)
                    }
                }
                if !compact && at == 0 && !playing {
                    Text("Press Start the moment the film starts. Pause here when you pause the film; nudge by 10 seconds if it drifts.")
                        .font(.footnote)
                        .foregroundStyle(Color.text2)
                        .multilineTextAlignment(.center)
                }
            }
            .padding(.horizontal, 20)
            .onChange(of: timeline.filter { $0.at <= at }.count) { _, n in
                withAnimation(.smooth(duration: 0.5)) { shown = n }
            }
        }
    }

    // MARK: Facts

    private func feed(_ title: Title, _ book: FactBook, _ cut: Cut, _ timeline: [(fact: Fact, at: Double)]) -> some View {
        ScrollView {
            feedStack(title, book, cut, timeline).padding(.vertical, 20)
        }
        .scrollIndicators(.hidden)
    }

    private func feedStack(_ title: Title, _ book: FactBook, _ cut: Cut, _ timeline: [(fact: Fact, at: Double)]) -> some View {
        let arrived = Array(timeline.prefix(shown))
        let over = watch.position(ref) >= cut.seconds
        return VStack(alignment: .leading, spacing: 16) {
            if over {
                VStack(alignment: .leading, spacing: 12) {
                    Text("That’s the film. How was it?").font(.display(.title3, weight: .bold))
                    HStack {
                        Button {
                            app.watching = nil
                            Task {
                                try? await Task.sleep(for: .milliseconds(500))
                                app.log = LogRequest(ref: ref)
                            }
                        } label: {
                            Label("Log", systemImage: "plus").frame(maxWidth: .infinity)
                        }
                        .buttonStyle(.glassProminent)
                        Button {
                            watch.close(ref)
                            dismiss()
                        } label: {
                            Text("Back to the film").frame(maxWidth: .infinity)
                        }
                        .buttonStyle(.glass)
                    }
                }
                .padding(18)
                .background(title.theme.surface.opacity(0.8), in: .rect(cornerRadius: 22))
            }
            if let latest = arrived.last {
                FactCard(title: title, fact: latest.fact, cut: cut, book: book, big: true)
                    .id(latest.fact.id)
                    .transition(.asymmetric(insertion: .push(from: .bottom).combined(with: .opacity), removal: .opacity))
            } else {
                VStack(alignment: .leading, spacing: 8) {
                    Image(systemName: "sparkles").font(.title2).foregroundStyle(title.theme.signal)
                    Text("\(timeline.count) facts are waiting in this cut").font(.headline)
                    Text("Each one arrives as its moment comes. Keep the phone face up; with the screen locked, they arrive as notifications.")
                        .font(.subheadline)
                        .foregroundStyle(Color.text2)
                }
                .padding(18)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(title.theme.surface.opacity(0.6), in: .rect(cornerRadius: 22))
            }
            if arrived.count > 1 {
                DisclosureGroup {
                    VStack(spacing: 12) {
                        ForEach(arrived.dropLast().reversed(), id: \.fact.id) { item in
                            FactCard(title: title, fact: item.fact, cut: cut, book: book)
                        }
                    }
                    .padding(.top, 12)
                } label: {
                    Text("Earlier facts (\(arrived.count - 1))").font(.headline)
                }
                .tint(.white)
            }
        }
        .padding(.horizontal, 20)
        .animation(.smooth(duration: 0.5), value: shown)
    }
}

/// Follows the hinge of a foldable iPhone: half open means it stands on the table.
private struct HingeWatcher: ViewModifier {
    @Binding var tabletop: Bool

    func body(content: Content) -> some View {
        if #available(iOS 27.1, *) {
            content.onHingeChange { _, new in
                withAnimation(.smooth) { tabletop = new.hinge?.status == .partiallyOpen }
            }
        } else {
            content
        }
    }
}

/// The runtime with a mark for each fact; drag to move the clock.
private struct Scrubber: View {
    let cut: Cut
    let timeline: [(fact: Fact, at: Double)]
    let position: Double
    let change: (Double) -> Void
    let commit: (Double) -> Void
    @Environment(\.theme) private var theme
    @State private var width: CGFloat = 1
    @State private var dragging = false

    var body: some View {
        let p = min(1, position / cut.seconds)
        VStack(spacing: 8) {
            ZStack(alignment: .leading) {
                Capsule().fill(.white.opacity(0.14)).frame(height: 6)
                Capsule().fill(theme.signal).frame(width: max(6, width * p), height: 6)
                ForEach(timeline, id: \.fact.id) { item in
                    Capsule()
                        .fill(item.at <= position ? theme.onSignal.opacity(0.9) : .white.opacity(0.55))
                        .frame(width: 2, height: 12)
                        .offset(x: width * item.at / cut.seconds - 1)
                }
                Circle()
                    .fill(.clear)
                    .frame(width: dragging ? 30 : 22, height: dragging ? 30 : 22)
                    .glassEffect(.regular.tint(theme.signal.opacity(0.5)).interactive(), in: .circle)
                    .offset(x: width * p - (dragging ? 15 : 11))
                    .animation(.snappy, value: dragging)
            }
            .frame(height: 44)
            .contentShape(.rect)
            .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { width = max(1, $0) }
            .gesture(
                DragGesture(minimumDistance: 0)
                    .onChanged { g in
                        dragging = true
                        change(seconds(g.location.x))
                    }
                    .onEnded { g in
                        dragging = false
                        commit(seconds(g.location.x))
                    }
            )
            HStack {
                Text(verbatim: "00:00:00")
                Spacer()
                Text(Timecode.string(cut.seconds))
            }
            .font(.mono(.caption2))
            .foregroundStyle(Color.text2)
        }
        .accessibilityElement()
        .accessibilityLabel(Text("Position in the film"))
        .accessibilityValue(Text(Timecode.string(position)))
        .accessibilityAdjustableAction { direction in
            commit(position + (direction == .increment ? 10 : -10))
        }
    }

    private func seconds(_ x: CGFloat) -> Double { Double(min(1, max(0, x / width))) * cut.seconds }
}

/// Start, pause and resume; once the film runs, the nudges come out of the play button's glass.
private struct PlayControls: View {
    enum Action { case toggle, nudge(Double) }

    let playing: Bool
    let started: Bool
    let over: Bool
    let act: (Action) -> Void
    @Environment(\.theme) private var theme
    @Namespace private var glass

    var body: some View {
        GlassEffectContainer(spacing: 14) {
            HStack(spacing: 10) {
                if started && !over {
                    nudge(-60, "gobackward.60", "Back 1 minute")
                    nudge(-10, "gobackward.10", "Back 10 seconds")
                }
                Button {
                    withAnimation(.bouncy) { act(.toggle) }
                } label: {
                    Group {
                        if started && !over {
                            Image(systemName: playing ? "pause.fill" : "play.fill")
                                .contentTransition(.symbolEffect(.replace))
                                .frame(width: 72, height: 72)
                        } else {
                            Label(over ? "Start over" : "Start", systemImage: over ? "arrow.counterclockwise" : "play.fill")
                                .frame(maxWidth: 300, minHeight: 60)
                        }
                    }
                    .font(.title2.weight(.bold))
                    .foregroundStyle(theme.onSignal)
                    .contentShape(.capsule)
                }
                .buttonStyle(.plain)
                .glassEffect(.regular.tint(theme.signal).interactive(), in: .capsule)
                .glassEffectID("play", in: glass)
                .accessibilityLabel(over ? Text("Start over") : !started ? Text("Start") : playing ? Text("Pause") : Text("Resume"))
                if started && !over {
                    nudge(10, "goforward.10", "Forward 10 seconds")
                    nudge(60, "goforward.60", "Forward 1 minute")
                }
            }
        }
        .sensoryFeedback(.impact(weight: .medium), trigger: playing)
    }

    private func nudge(_ s: Double, _ symbol: String, _ label: LocalizedStringKey) -> some View {
        Button {
            act(.nudge(s))
        } label: {
            Label(label, systemImage: symbol)
                .labelStyle(.iconOnly)
                .font(.title3.weight(.semibold))
                .frame(width: 50, height: 50)
                .contentShape(.circle)
        }
        .buttonStyle(.plain)
        .glassEffect(.regular.interactive(), in: .circle)
        .glassEffectID("n\(Int(s))", in: glass)
        .glassEffectTransition(.matchedGeometry)
    }
}
