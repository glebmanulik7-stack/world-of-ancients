# Сборка и установка

## Web
Открыть `index.html` в браузере (нужен интернет для Three.js).
Для своего хостинга: `npm install`, затем `npm run build`. Готовый сайт в `dist/www`.

## APK для Android через GitHub (без установки программ)
1. Создать репозиторий на github.com.
2. Загрузить в него содержимое архива, вместе с папкой `.github` (она скрытая).
3. Открыть вкладку **Actions**, дождаться задания **Android APK**.
4. Внизу страницы запуска скачать `world-of-ancients-apk`, распаковать,
   перенести `app-debug.apk` на телефон и установить (разрешить установку из этого источника).

## APK на своём компьютере
Нужны Node.js 22, JDK 21 и Android Studio (Capacitor 8).

    npm install
    npm run build
    npx cap add android
    npm run android
    npx cap open android

В `AndroidManifest.xml` для `.MainActivity` добавить `android:screenOrientation="sensorLandscape"`.

## Что не проверено
Эта сборка ни разу не запускалась: в среде разработки нет Android SDK и доступа к пакетам.
Получается отладочный APK. Для Google Play нужны подпись своим ключом и сборка `bundleRelease`.
