plugins { id("com.android.application") }

// The release builder passes the version of the release: -PappVersion=1.6
val appVersion = providers.gradleProperty("appVersion").getOrElse("1.9")
val signingKey = rootProject.file("sideload.keystore")

android {
    namespace = "nl.rajeevan.heartbus"
    compileSdk = 36
    defaultConfig {
        applicationId = "nl.rajeevan.heartbus"
        minSdk = 26
        targetSdk = 36
        // 1.6 becomes 10600 and 1.6.2 becomes 10602, so every new version installs over the last one.
        versionCode = appVersion.split(".").map(String::toInt).let { it[0] * 10000 + it.getOrElse(1) { 0 } * 100 + it.getOrElse(2) { 0 } }
        versionName = appVersion
    }
    // Every version has to be signed with the same key, or phones refuse the update.
    // The key is not in the repository. Without it, Gradle builds an unsigned app.
    signingConfigs {
        create("sideload") {
            storeFile = signingKey
            storePassword = "heartbus"
            keyAlias = "heartbus"
            keyPassword = "heartbus"
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
            if (signingKey.exists()) signingConfig = signingConfigs.getByName("sideload")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}
