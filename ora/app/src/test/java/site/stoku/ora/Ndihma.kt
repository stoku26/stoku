package site.stoku.ora

import androidx.compose.ui.test.hasScrollToNodeAction
import androidx.compose.ui.test.junit4.ComposeContentTestRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performScrollToIndex
import kotlin.math.abs

/**
 * E lëviz listën derisa teksti të jetë sa më afër mesit të ekranit. performScrollToNode i Compose-it S'PËRDORET te ora: te
 * ScalingLazyColumn rreshtat zvogëlohen te skaji, prandaj ai lëvizte pa fund me pjesë të pikselit dhe testet ngecnin te CI-ja (2.1.2027).
 */
fun ComposeContentTestRule.shko(teksti: String) {
    val lista = onNode(hasScrollToNodeAction())
    val mesi = onRoot().fetchSemanticsNode().size.height / 2f
    var rreshti = -1; var meAfer = Float.MAX_VALUE
    for (i in 0..400) {
        try { lista.performScrollToIndex(i) } catch (e: IllegalArgumentException) { break } // u kalua rreshti i fundit
        waitForIdle()
        val larg = onAllNodesWithText(teksti).fetchSemanticsNodes().minOfOrNull { abs(it.boundsInRoot.center.y - mesi) } ?: continue
        if (larg < meAfer) { meAfer = larg; rreshti = i } else if (larg > meAfer + 1f) break // po largohet nga mesi
    }
    if (rreshti < 0) throw AssertionError("s'u gjet te lista: $teksti")
    lista.performScrollToIndex(rreshti); waitForIdle()
}
