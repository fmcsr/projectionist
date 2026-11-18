import ActivityKit
import AppIntents
import SwiftUI
import WidgetKit

@main
struct ProjectionistWidgets: WidgetBundle {
    var body: some Widget {
        WatchLiveActivity()
    }
}

/// Watch-along on the Lock Screen and in the Dynamic Island: where the film is, the latest fact, and a countdown to the
/// next one. The system runs the clock and the progress bar by itself; the app updates the facts.
struct WatchLiveActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: WatchActivityAttributes.self) { context in
            LockScreen(context: context)
                .activityBackgroundTint(Color(hex: context.attributes.bg).opacity(0.55))
                .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { context in
            let accent = Color(hex: context.attributes.accent)
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Label {
                        Text(context.attributes.title).font(.headline).lineLimit(1)
                    } icon: {
                        Image(systemName: "film.stack").foregroundStyle(accent)
                    }
                    .padding(.leading, 4)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    FilmClock(state: context.state, runtime: context.attributes.runtime)
                        .font(.system(.headline, design: .monospaced))
                        .padding(.trailing, 4)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(alignment: .leading, spacing: 8) {
                        Latest(context: context)
                        Progress(context: context).tint(accent)
                        Controls(state: context.state, accent: accent)
                    }
                    .padding(.horizontal, 4)
                }
            } compactLeading: {
                Image(systemName: "film.stack").foregroundStyle(accent)
            } compactTrailing: {
                FilmClock(state: context.state, runtime: context.attributes.runtime)
                    .font(.system(.caption, design: .monospaced))
                    .frame(maxWidth: 64)
            } minimal: {
                Image(systemName: "film.stack").foregroundStyle(accent)
            }
            .keylineTint(accent)
        }
    }
}

/// Where the film is: ticking by itself while it plays (and stopping at the end), still when paused.
private struct FilmClock: View {
    let state: WatchActivityAttributes.ContentState
    let runtime: Double
    var body: some View {
        if state.playing {
            Text(timerInterval: state.filmStart...state.filmStart.addingTimeInterval(runtime), countsDown: false)
                .monospacedDigit()
                .multilineTextAlignment(.trailing)
        } else {
            Text(Timecode.string(state.position)).monospacedDigit()
        }
    }
}

private struct Progress: View {
    let context: ActivityViewContext<WatchActivityAttributes>
    var body: some View {
        let s = context.state
        let end = s.filmStart.addingTimeInterval(context.attributes.runtime)
        if s.playing, s.filmStart < end {
            ProgressView(timerInterval: s.filmStart...end, countsDown: false) { EmptyView() } currentValueLabel: { EmptyView() }
        } else {
            ProgressView(value: min(s.position, context.attributes.runtime), total: max(1, context.attributes.runtime))
        }
    }
}

private struct Latest: View {
    let context: ActivityViewContext<WatchActivityAttributes>
    var body: some View {
        let s = context.state
        VStack(alignment: .leading, spacing: 3) {
            if let title = s.latestTitle {
                Text(s.latestCode ?? "").font(.system(.caption2, design: .monospaced)).foregroundStyle(.secondary)
                Text(title).font(.subheadline.weight(.semibold)).lineLimit(2)
            } else {
                Text("Facts arrive as their moment comes").font(.subheadline).foregroundStyle(.secondary)
            }
            // Once the next fact's moment passes with the app asleep, the content is stale: the fact came as a
            // notification, and opening the app brings this up to date.
            if context.isStale {
                Text("New facts have come. Open to catch up.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            } else if let next = s.nextAt {
                Text("Next fact at \(Timecode.string(next))")
                    .font(.caption.monospacedDigit())
                    .foregroundStyle(.secondary)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

private struct Controls: View {
    let state: WatchActivityAttributes.ContentState
    let accent: Color
    var body: some View {
        HStack(spacing: 10) {
            Button(intent: WatchControlIntent(.back10)) {
                Label("Back 10 seconds", systemImage: "gobackward.10").labelStyle(.iconOnly)
            }
            .tint(.white)
            Button(intent: WatchControlIntent(.toggle)) {
                Label(state.playing ? "Pause" : "Resume", systemImage: state.playing ? "pause.fill" : "play.fill")
                    .labelStyle(.iconOnly)
                    .frame(maxWidth: .infinity)
            }
            .tint(accent)
            Button(intent: WatchControlIntent(.forward10)) {
                Label("Forward 10 seconds", systemImage: "goforward.10").labelStyle(.iconOnly)
            }
            .tint(.white)
        }
        .buttonStyle(.bordered)
        .buttonBorderShape(.capsule)
    }
}

private struct LockScreen: View {
    let context: ActivityViewContext<WatchActivityAttributes>
    var body: some View {
        let accent = Color(hex: context.attributes.accent)
        VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .firstTextBaseline) {
                Label {
                    Text(context.attributes.title).font(.headline).lineLimit(1)
                } icon: {
                    Image(systemName: "film.stack").foregroundStyle(accent)
                }
                Spacer()
                FilmClock(state: context.state, runtime: context.attributes.runtime).font(.system(.title3, design: .monospaced).weight(.semibold))
            }
            Latest(context: context)
            Progress(context: context).tint(accent)
            HStack {
                Text("\(context.state.shown) of \(context.attributes.total) facts · \(context.attributes.cut)")
                    .font(.caption2.monospaced())
                    .foregroundStyle(.secondary)
                Spacer()
                Controls(state: context.state, accent: accent).frame(maxWidth: 170)
            }
        }
        .padding(16)
        .foregroundStyle(.white)
    }
}
