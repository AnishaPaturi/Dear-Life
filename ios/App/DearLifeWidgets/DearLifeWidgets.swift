import WidgetKit
import SwiftUI

struct DearLifeSnapshot: Codable {
    let schemaVersion: Int
    let generatedAt: String
    let nutrition: NutritionData?
    let hydration: HydrationData?
    let fasting: FastingData?
    let habits: HabitsData?
    let reading: ReadingData?
    let fitness: FitnessData?
    struct FitnessData: Codable {
        let activeMinutes: Double
        let activeGoal: Double
        let steps: Int
        let stepsGoal: Int
        let weeklyWorkouts: Int
        let weeklyGoal: Int
    }

    struct NutritionData: Codable {
        let calories: Int
        let calorieGoal: Int
        let proteinG: Double
        let carbsG: Double
        let fatG: Double
    }
    struct HydrationData: Codable {
        let amountMl: Int
        let goalMl: Int
    }
    struct FastingData: Codable {
        let isActive: Bool
        let protocolName: String
        enum CodingKeys: String, CodingKey {
            case isActive, startedAt, targetHours
            case protocolName = "protocol"
        }
        let startedAt: String?
        let targetHours: Double
    }
    struct HabitsData: Codable {
        let completedToday: Int
        let totalToday: Int
        let topStreak: Int
    }
    struct ReadingData: Codable {
        let currentBookTitle: String?
        let progressPct: Int
        let dailyMinutes: Int
    }
}

struct DearLifeEntry: TimelineEntry {
    let date: Date
    let snapshot: DearLifeSnapshot?
}

struct DearLifeProvider: TimelineProvider {
    private let appGroupId = "group.app.dearlife.unified"
    private let snapshotKey = "dear_life_widget_snapshot_v1"

    func placeholder(in context: Context) -> DearLifeEntry {
        DearLifeEntry(date: Date(), snapshot: nil)
    }

    func getSnapshot(in context: Context, completion: @escaping (DearLifeEntry) -> Void) {
        completion(DearLifeEntry(date: Date(), snapshot: loadSnapshot()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<DearLifeEntry>) -> Void) {
        let entry = DearLifeEntry(date: Date(), snapshot: loadSnapshot())
        let nextUpdate = Calendar.current.date(byAdding: .minute, value: 15, to: Date()) ?? Date()
        completion(Timeline(entries: [entry], policy: .after(nextUpdate)))
    }

    private func loadSnapshot() -> DearLifeSnapshot? {
        guard let defaults = UserDefaults(suiteName: appGroupId),
              let raw = defaults.string(forKey: snapshotKey),
              let data = raw.data(using: .utf8) else {
            return nil
        }
        return try? JSONDecoder().decode(DearLifeSnapshot.self, from: data)
    }
}

struct DearLifeWidgetView: View {
    var entry: DearLifeProvider.Entry

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("DEAR, LIFE")
                .font(.caption2)
                .fontWeight(.semibold)
                .foregroundColor(Color(red: 0.62, green: 0.11, blue: 0.14))
            if let s = entry.snapshot {
                if let n = s.nutrition {
                    Text("\(n.calories) / \(n.calorieGoal) kcal").font(.headline)
                }
                if let h = s.hydration {
                    Text("Water: \(h.amountMl) / \(h.goalMl) ml").font(.caption)
                }
                if let f = s.fitness {
                    Link(destination: URL(string: "dearlife://fitness")!) {
                        Text("Movement: \(Int(f.activeMinutes)) / \(Int(f.activeGoal)) min")
                            .font(.caption2)
                    }
                }
                if let h = s.habits {
                    Text("Habits: \(h.completedToday)/\(h.totalToday)").font(.caption2)
                }
            } else {
                Text("Open Dear, Life to sync")
                    .font(.caption)
                    .foregroundColor(.secondary)
            }
        }
        .padding()
        .containerBackground(Color(red: 0.99, green: 0.98, blue: 0.97), for: .widget)
    }
}

@main
struct DearLifeWidgets: Widget {
    let kind: String = "DearLifeWidgets"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: DearLifeProvider()) { entry in
            DearLifeWidgetView(entry: entry)
        }
        .configurationDisplayName("Dear, Life")
        .description("Daily nutrition, hydration, fasting, habits, and reading progress.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}
