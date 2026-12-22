import Foundation
import Capacitor
import WidgetKit

@objc(DearLifeWidgetBridgePlugin)
public class DearLifeWidgetBridgePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "DearLifeWidgetBridgePlugin"
    public let jsName = "DearLifeWidgetBridge"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "updateSnapshot", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clearSnapshot", returnType: CAPPluginReturnPromise)
    ]

    private let defaultAppGroupId = "group.app.dearlife.unified"
    private let snapshotKey = "dear_life_widget_snapshot_v1"

    @objc func updateSnapshot(_ call: CAPPluginCall) {
        let appGroupId = call.getString("appGroupId") ?? defaultAppGroupId
        guard let payload = call.getString("payload") else {
            call.reject("Missing payload")
            return
        }
        guard let defaults = UserDefaults(suiteName: appGroupId) else {
            call.reject("Unable to open App Group UserDefaults: \(appGroupId)")
            return
        }
        defaults.set(payload, forKey: snapshotKey)
        defaults.synchronize()
        if #available(iOS 14.0, *) {
            WidgetCenter.shared.reloadAllTimelines()
        }
        call.resolve(["updated": true])
    }

    @objc func clearSnapshot(_ call: CAPPluginCall) {
        let appGroupId = call.getString("appGroupId") ?? defaultAppGroupId
        if let defaults = UserDefaults(suiteName: appGroupId) {
            defaults.removeObject(forKey: snapshotKey)
            defaults.synchronize()
        }
        if #available(iOS 14.0, *) {
            WidgetCenter.shared.reloadAllTimelines()
        }
        call.resolve(["cleared": true])
    }
}
