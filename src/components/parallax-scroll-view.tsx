import type { PropsWithChildren, ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  interpolate,
  useAnimatedRef,
  useAnimatedStyle,
  useScrollOffset,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const HEADER_HEIGHT = 260;

type Props = PropsWithChildren<{
  headerImage: ReactNode;
  headerColor: string;
  backgroundColor: string;
}>;

export default function ParallaxScrollView({
  children,
  headerImage,
  headerColor,
  backgroundColor,
}: Props) {
  const insets = useSafeAreaInsets();
  const height = HEADER_HEIGHT + insets.top;
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const scrollOffset = useScrollOffset(scrollRef);
  const headerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(
          scrollOffset.value,
          [-height, 0, height],
          [-height / 2, 0, height * 0.75],
        ),
      },
      {
        scale: interpolate(scrollOffset.value, [-height, 0, height], [2, 1, 1]),
      },
    ],
  }));

  return (
    <View style={{ flex: 1, backgroundColor }}>
      <Animated.ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        scrollEventThrottle={16}
      >
        <Animated.View
          style={[
            styles.header,
            { height, backgroundColor: headerColor },
            headerAnimatedStyle,
          ]}
        >
          {headerImage}
        </Animated.View>
        <View style={[styles.content, { backgroundColor }]}>{children}</View>
      </Animated.ScrollView>
      {/* Franja fija: el contenido no se mezcla con la barra de estado. */}
      <View
        style={[
          styles.statusBar,
          { height: insets.top, backgroundColor: headerColor },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { overflow: "hidden" },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 32,
    gap: 24,
  },
  statusBar: { position: "absolute", top: 0, left: 0, right: 0 },
});
