import { useTranslation } from "react-i18next"
import { ScrollView, StyleSheet, View } from "react-native"
import { Text } from "../components/Styled"
import {
  FONT_SIZE,
  FONT_WEIGHT,
  GAP,
  MAX_WIDTH,
  PADDING,
  useTheme,
} from "../utils/theme"

export default function Privacy() {
  const theme = useTheme()
  const { t } = useTranslation()
  const styles = StyleSheet.create({
    container: {
      alignItems: "center",
      paddingVertical: PADDING.xl,
      gap: GAP.xl,
    },
    contentContainer: {
      maxWidth: MAX_WIDTH,
      paddingHorizontal: PADDING.xl,
      paddingBottom: 200,
    },
    body: {
      fontSize: FONT_SIZE.md,
      lineHeight: FONT_SIZE.md + GAP.md,
      marginBottom: PADDING.xl,
    },
    header: {
      fontSize: FONT_SIZE.md,
      fontWeight: FONT_WEIGHT.bold,
      marginBottom: PADDING.lg,
    },
  })
  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={styles.container}
    >
      <View style={styles.contentContainer}>
        <Text style={styles.body}>{t("privacy.lastUpdated")}</Text>
        <Text style={styles.body}>{t("privacy.intro")}</Text>
        <Text style={styles.header}>{t("privacy.dataCollectionTitle")}</Text>
        <Text style={styles.body}>{t("privacy.dataCollectionBody")}</Text>
        <Text style={styles.header}>{t("privacy.thirdPartyTitle")}</Text>
        <Text style={styles.body}>{t("privacy.thirdPartyBody")}</Text>
        <Text style={styles.header}>{t("privacy.cookiesTitle")}</Text>
        <Text style={styles.body}>{t("privacy.cookiesBody")}</Text>
        <Text style={styles.header}>{t("privacy.securityTitle")}</Text>
        <Text style={styles.body}>{t("privacy.securityBody")}</Text>
        <Text style={styles.header}>{t("privacy.retentionTitle")}</Text>
        <Text style={styles.body}>{t("privacy.retentionBody")}</Text>
        <Text style={styles.header}>{t("privacy.childrenTitle")}</Text>
        <Text style={styles.body}>{t("privacy.childrenBody")}</Text>
        <Text style={styles.header}>{t("privacy.rightsTitle")}</Text>
        <Text style={styles.body}>{t("privacy.rightsBody")}</Text>
        <Text style={styles.header}>{t("privacy.complianceTitle")}</Text>
        <Text style={styles.body}>{t("privacy.complianceBody")}</Text>
        <Text style={styles.header}>{t("privacy.changesTitle")}</Text>
        <Text style={styles.body}>{t("privacy.changesBody")}</Text>
        <Text style={styles.header}>{t("privacy.contactTitle")}</Text>
        <Text style={styles.body}>{t("privacy.contactBody")}</Text>
      </View>
    </ScrollView>
  )
}
