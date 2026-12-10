plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.plugin.compose")
}

val numri = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()

android {
    namespace = "site.stoku.ora"
    // Wear OS 6 / One UI 8 Watch (Android 16, API 36): ora e pronarit (Galaxy Watch Ultra 2025). Minimumi mbetet API 30.
    compileSdk = 37

    defaultConfig {
        applicationId = "site.stoku.ora"
        minSdk = 30
        targetSdk = 36
        versionCode = numri
        versionName = "1.0.$numri"
    }

    // Çelësi i VJETËR i nënshkrimit (publik në repo, prandaj s'mbron më). Gradle-i nënshkruan me të; GitHub Actions pastaj
    // e rinënshkruan APK-në me .github/apk/nenshkruaj.sh: v3 me vulën e re të enkriptuar + zinxhirin e ndërrimit (README.md).
    signingConfigs {
        create("stoku") {
            storeFile = file("../stoku-ora.jks")
            storePassword = "stokuora"
            keyAlias = "stoku"
            keyPassword = "stokuora"
        }
    }
    buildTypes {
        release {
            // Play Console (27.11.2026, ora 1.0.89: "DEX code optimization is below our threshold ... Obfuscation (1%)", afati shkurt 2027):
            // R8 i plotë dhe heqja e burimeve të papërdorura VETËM te versioni play (proguard-play.pro), si te telefoni (vendas). Versioni
            // github (APK-ja e orës te GitHub) mbetet si më parë: proguard-github.pro i fik ndryshimet e R8-it. AAB-ja e mban vetë "mapping"-un.
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.getByName("stoku")
        }
        debug { signingConfig = signingConfigs.getByName("stoku") }
    }
    // Google Play (pronari 26.11.2026: "Krejt 100% identik ... edhe e qesmi bashk me telefon"): dy versione nga i njëjti kod, si te vendas/.
    // "github" = si deri tani (APK te Releases "ora-vNN", përditësimi vetë). "play" = AAB për Google Play te i njëjti aplikacion si telefoni:
    // e njëjta paketë app.stoku.android (Play i bashkon telefonin dhe orën vetëm me paketë të njëjtë), përditësimi vetëm nga Play,
    // versionCode 1 000 000 + numri (çdo AAB i një aplikacioni në Play duhet numër tjetër; telefoni është në qindëshe).
    flavorDimensions += "shperndarja"
    productFlavors {
        create("github") { dimension = "shperndarja"; isDefault = true; proguardFiles("proguard-github.pro") }
        // Pronari (10.12.2026): versioni i Play-it i orës nis nga 1.0.0 (ndërtimi 137 në main); versionCode s'ndryshon (rritet gjithmonë)
        create("play") { dimension = "shperndarja"; applicationId = "app.stoku.android"; versionCode = 1_000_000 + numri; versionName = "1.0." + maxOf(0, numri - 137); proguardFiles("proguard-play.pro") }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    // AGP 9: Kotlin i brendshëm (pa pluginin kotlin-android); jvmTarget merret nga compileOptions (17)
    buildFeatures { compose = true }
    // Pamjet e orës për Google Play (Robolectric + Roborazzi, pa orë): app/build/pamjet/ora-*.png (PamjetOraTest)
    testOptions {
        unitTests {
            isIncludeAndroidResources = true
            all {
                it.systemProperty("robolectric.graphicsMode", "NATIVE")
                it.systemProperty("roborazzi.test.record", "true")
            }
        }
    }
    lint {
        checkReleaseBuilds = false
        abortOnError = false
    }
}

dependencies {
    implementation(platform("androidx.compose:compose-bom:2024.09.00"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.activity:activity-compose:1.9.2")
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.wear.compose:compose-material:1.4.0")
    implementation("androidx.wear.compose:compose-foundation:1.4.0")
    implementation("androidx.wear.tiles:tiles:1.5.0") // Play: "critical note" te 1.4.0
    implementation("androidx.wear.protolayout:protolayout:1.3.0") // Play: "critical note" te protolayout-proto 1.2.0
    implementation("androidx.wear.watchface:watchface-complications-data-source-ktx:1.2.1")
    implementation("androidx.concurrent:concurrent-futures-ktx:1.2.0")
    // Play (01.12.2026, "An SDK version you are using is outdated": androidx.fragment:fragment 1.1.0): e sjell preference 1.1.0 nga
    // watchface-complications (edhe 1.3.0); versioni i ri i detyruar këtu
    implementation("androidx.fragment:fragment:1.9.1")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")

    testImplementation("junit:junit:4.13.2")
    testImplementation("org.robolectric:robolectric:4.13")
    testImplementation(platform("androidx.compose:compose-bom:2024.09.00"))
    testImplementation("androidx.compose.ui:ui-test-junit4")
    testImplementation("io.github.takahirom.roborazzi:roborazzi:1.32.2")
    testImplementation("io.github.takahirom.roborazzi:roborazzi-compose:1.32.2")
    debugImplementation("androidx.compose.ui:ui-test-manifest")
}
