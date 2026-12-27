# FinMate Pro Android (GitHub Actions Build)

## How to build APK without a laptop:
1. Create a new repository on GitHub (e.g., `finmate-pro-apk`).
2. Extract this ZIP and upload all files & folders (including the `.github` folder) to the repository.
3. Go to the **Actions** tab in GitHub.
4. Click on **Build FinMate Android APK** -> **Run workflow** (it also runs automatically on push).
5. When finished (~2 minutes), download **FinMate-Pro-APK** from **Artifacts** and install `app-debug.apk` on your phone.

## Included Features:
- Embeds `FinMate_Wallet_Alarm_Fixed-v27.html` directly inside the app.
- Native `AlarmManager` bridge: alarms (including 9:00 AM & 6:00 PM due date alarms) fire even when the app is completely closed.
- Auto-reschedules alarms after phone restart (`BootReceiver`).
