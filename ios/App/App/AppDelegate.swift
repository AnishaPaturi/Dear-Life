import Foundation
import WidgetKit
import UIKit
import Capacitor
import UserNotifications

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Override point for customization after application launch.
        return true
    }

    func applicationWillResignActive(_ application: UIApplication) {
        // Sent when the application is about to move from active to inactive state. This can occur for certain types of temporary interruptions (such as an incoming phone call or SMS message) or when the user quits the application and it begins the transition to the background state.
        // Use this method to pause ongoing tasks, disable timers, and invalidate graphics rendering callbacks. Games should use this method to pause the game.
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        // Use this method to release shared resources, save user data, invalidate timers, and store enough application state information to restore your application to its current state in case it is terminated later.
        // If your application supports background execution, this method is called instead of applicationWillTerminate: when the user quits.
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Called when the application is about to terminate. Save data if appropriate. See also applicationDidEnterBackground:.
    }

    func application(_ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]) -> Bool {
        // Called when the app was launched with a url. Feel free to add additional processing here,
        // but if you want the App API to support tracking app url opens, make sure to keep this call
        return ApplicationDelegateProxy.shared.application(app, open: url, options: options)
    }

    func application(_ application: UIApplication, continue userActivity: NSUserActivity, restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void) -> Bool {
        // Called when the app was launched with an activity, including Universal Links.
        // Feel free to add additional processing here, but if you want the App API to support
        // tracking app url opens, make sure to keep this call
        return ApplicationDelegateProxy.shared.application(application, continue: userActivity, restorationHandler: restorationHandler)
    }

}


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
        let appGroupId = defaultAppGroupId
        guard FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: appGroupId) != nil else {
            call.reject("App Group entitlement unavailable")
            return
        }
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
        let appGroupId = defaultAppGroupId
        guard FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: appGroupId) != nil else {
            call.reject("App Group entitlement unavailable")
            return
        }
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


@objc(DearLifeNotificationsPlugin)
public class DearLifeNotificationsPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "DearLifeNotificationsPlugin"
    public let jsName = "DearLifeNotifications"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "permission", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "request", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "schedule", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cancel", returnType: CAPPluginReturnPromise)
    ]
    @objc func permission(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().getNotificationSettings { settings in
            let status = settings.authorizationStatus
            call.resolve(["status": status == .authorized || status == .provisional || status == .ephemeral ? "granted" : status == .denied ? "denied" : "default"])
        }
    }
    @objc func request(_ call: CAPPluginCall) {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .badge, .sound]) { granted, error in
            if let error = error { call.reject(error.localizedDescription); return }
            call.resolve(["status": granted ? "granted" : "denied"])
        }
    }
    @objc func schedule(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), !id.isEmpty else { call.reject("Missing notification ID"); return }
        let content = UNMutableNotificationContent()
        content.title = call.getString("title") ?? "Dear, Life"
        content.body = call.getString("body") ?? ""
        content.sound = .default
        let delay = max(1, call.getDouble("delay") ?? 1)
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: delay, repeats: false)
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: id, content: content, trigger: trigger)) { error in
            if let error = error { call.reject(error.localizedDescription) } else { call.resolve() }
        }
    }
    @objc func cancel(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else { call.reject("Missing notification ID"); return }
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [id])
        call.resolve()
    }
}
@objc(DearLifeBridgeViewController)
class DearLifeBridgeViewController: CAPBridgeViewController, UNUserNotificationCenterDelegate {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(DearLifeNotificationsPlugin())
        bridge?.registerPluginInstance(DearLifeWidgetBridgePlugin())
        UNUserNotificationCenter.current().delegate = self
    }
    func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification, withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.banner, .list, .sound])
    }
}
