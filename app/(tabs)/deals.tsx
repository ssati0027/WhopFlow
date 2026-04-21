import { StyleSheet, Text, View, ScrollView, Pressable, SafeAreaView, TextInput } from 'react-native';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function DealsScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Discover Deals</Text>
        <Pressable style={styles.iconBtn}>
          <FontAwesome name="bell" size={16} color="#fff" />
        </Pressable>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchBox}>
          <FontAwesome name="search" size={14} color="#888" style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search communities..."
            placeholderTextColor="#888"
          />
        </View>
      </View>

      <View style={styles.tabsContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
          <Pressable style={[styles.tabBtn, styles.tabBtnActive]}><Text style={[styles.tabText, styles.tabTextActive]}>All</Text></Pressable>
          <Pressable style={styles.tabBtn}><Text style={styles.tabText}>High Pay</Text></Pressable>
          <Pressable style={styles.tabBtn}><Text style={styles.tabText}>New</Text></Pressable>
          <Pressable style={styles.tabBtn}><Text style={styles.tabText}>TikTok</Text></Pressable>
        </ScrollView>
      </View>

      <View style={styles.badgesContainer}>
        <View style={[styles.badge, styles.badgePurple]}><Text style={styles.badgeTextPurple}>Fitness 🔥</Text></View>
        <View style={[styles.badge, styles.badgeGreen]}><Text style={styles.badgeTextGreen}>Crypto</Text></View>
        <View style={[styles.badge, styles.badgeOrange]}><Text style={styles.badgeTextOrange}>Tech</Text></View>
        <View style={styles.badgeDefault}><Text style={styles.badgeTextDefault}>+ More</Text></View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} style={styles.content}>
        <View style={styles.sectionHd}>
          <Text style={styles.sectionHdText}>14 deals found</Text>
          <Text style={styles.sectionHdAuto}>Auto-scan ON</Text>
        </View>

        {/* Top Pick Deal Card */}
        <View style={[styles.dealCard, styles.dealCardHot]}>
          <View style={styles.dealRowHeader}>
            <View style={{ flex: 1 }}>
              <View style={[styles.badgeSm, styles.badgePurpleSm]}><Text style={styles.badgeTextPurple}>⭐ Top Pick · AI Score 94</Text></View>
              <Text style={styles.dealTitle}>MindsetMasters Club</Text>
              <Text style={styles.dealSub}>Personal dev · 500K members</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.priceBig}>$320</Text>
              <Text style={styles.priceSub}>per deal</Text>
            </View>
          </View>

          <View style={styles.aiBox}>
            <Text style={styles.aiBoxTitle}>Requirements (AI parsed)</Text>
            <Text style={styles.aiBoxText}>1× 60s video · TikTok + IG · 100K views · 14-day window</Text>
          </View>

          <View style={styles.actionsRow}>
            <Pressable style={styles.autoJoinBtn}>
              <Text style={styles.autoJoinBtnText}>Auto-join</Text>
            </Pressable>
            <Pressable style={styles.externalBtn}>
              <FontAwesome name="external-link" size={14} color="#fff" />
            </Pressable>
          </View>
        </View>

        {/* Regular Deal Card */}
        <View style={styles.dealCard}>
          <View style={styles.dealRowHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.dealTitle}>DropshipKings</Text>
              <Text style={styles.dealSub}>E-commerce · 220K members</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.priceBigGreen}>$150</Text>
              <Text style={styles.priceSub}>per deal</Text>
            </View>
          </View>

          <Text style={styles.simpleReq}>1× 30s clip · TikTok only · 50K views</Text>
          
          <View style={styles.aiMiniBox}>
            <Text style={styles.aiMiniText}>AI Score: 78 · Est. completion: 6 days</Text>
          </View>
        </View>
        
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.dark.card,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.card,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 44,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  searchInput: {
    flex: 1,
    color: '#fff',
    fontSize: 14,
  },
  tabsContainer: {
    marginBottom: 16,
  },
  tabsScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  tabBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  tabBtnActive: {
    backgroundColor: Colors.dark.primary,
  },
  tabText: {
    color: '#888',
    fontSize: 13,
    fontWeight: '600',
  },
  tabTextActive: {
    color: '#fff',
  },
  badgesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgePurple: { backgroundColor: 'rgba(108, 99, 255, 0.15)' },
  badgeGreen: { backgroundColor: 'rgba(16, 185, 129, 0.15)' },
  badgeOrange: { backgroundColor: 'rgba(245, 158, 11, 0.15)' },
  badgeDefault: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeTextPurple: { color: Colors.dark.primary, fontSize: 11, fontWeight: 'bold' },
  badgeTextGreen: { color: Colors.dark.success, fontSize: 11, fontWeight: 'bold' },
  badgeTextOrange: { color: Colors.dark.warning, fontSize: 11, fontWeight: 'bold' },
  badgeTextDefault: { color: '#888', fontSize: 11, fontWeight: 'bold' },
  content: {
    paddingHorizontal: 16,
  },
  sectionHd: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionHdText: { color: '#888', fontSize: 13, fontWeight: '600' },
  sectionHdAuto: { color: Colors.dark.primary, fontSize: 11, fontWeight: 'bold' },
  dealCard: {
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    marginBottom: 12,
  },
  dealCardHot: {
    borderColor: 'rgba(108, 99, 255, 0.4)',
    backgroundColor: '#1a1a2e',
  },
  dealRowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  badgeSm: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 8,
  },
  badgePurpleSm: { backgroundColor: 'rgba(108, 99, 255, 0.15)' },
  dealTitle: { fontSize: 16, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  dealSub: { fontSize: 12, color: '#888' },
  priceBig: { fontSize: 22, fontWeight: 'bold', color: Colors.dark.primary },
  priceBigGreen: { fontSize: 22, fontWeight: 'bold', color: Colors.dark.success },
  priceSub: { fontSize: 11, color: '#888', textAlign: 'right' },
  aiBox: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    padding: 12,
    marginTop: 16,
  },
  aiBoxTitle: { fontSize: 11, color: '#9D97FF', fontWeight: 'bold', marginBottom: 6 },
  aiBoxText: { fontSize: 12, color: '#aaa', lineHeight: 18 },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  autoJoinBtn: {
    flex: 1,
    backgroundColor: Colors.dark.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  autoJoinBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  externalBtn: {
    width: 48,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  simpleReq: {
    fontSize: 12,
    color: '#888',
    marginTop: 12,
  },
  aiMiniBox: {
    backgroundColor: 'rgba(108, 99, 255, 0.1)',
    borderRadius: 8,
    padding: 8,
    marginTop: 12,
  },
  aiMiniText: {
    color: '#9D97FF',
    fontSize: 11,
    fontWeight: '500',
  }
});
