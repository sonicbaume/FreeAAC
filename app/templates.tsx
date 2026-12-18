import { ScrollView, StyleSheet, View } from "react-native"
import BoardCard from "../components/Board/BoardCard"
import FeedbackFab from "../components/FeedbackFab"
import { templates } from "../utils/consts"
import { GAP, MAX_WIDTH, PADDING } from "../utils/theme"

export default function Templates() {
  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.container}>
        <View style={styles.list}>
          {templates.map((template, i) => (
            <BoardCard key={i} board={template} />
          ))}
        </View>
      </ScrollView>
      <FeedbackFab />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    paddingVertical: PADDING.xl,
    gap: GAP.xl,
    paddingBottom: 200,
  },
  list: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    maxWidth: MAX_WIDTH,
    paddingHorizontal: PADDING.xxl,
    gap: GAP.xl,
  },
})
