package site.stoku.ora

import androidx.compose.ui.test.hasScrollToNodeAction
import androidx.compose.ui.test.junit4.ComposeContentTestRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performScrollToIndex

/**
 * E vendos në mes të ekranit rreshtin me këtë tekst. performScrollToNode i Compose-it S'PËRDORET te ora: te ScalingLazyColumn rreshtat
 * zvogëlohen te skaji, prandaj ai lëvizte pa fund me pjesë të pikselit dhe testet ngecnin te CI-ja (2.1.2027).
 */
fun ComposeContentTestRule.shko(teksti: String) {
    val lista = onNode(hasScrollToNodeAction())
    val mesi = onRoot().fetchSemanticsNode().size.height / 2f
    for (i in 0..400) { // jashtë listës: performScrollToIndex e ndal vetë testin me gabim
        lista.performScrollToIndex(i); waitForIdle()
        if (onAllNodesWithText(teksti).fetchSemanticsNodes().any { mesi in it.boundsInRoot.top..it.boundsInRoot.bottom }) return
    }
    throw AssertionError("s'u gjet te lista: $teksti")
}
