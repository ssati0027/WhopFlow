import { StyleSheet, Text, View, ScrollView, Pressable, SafeAreaView } from 'react-native';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function DashboardScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.earningsHeader}>
          <Text style={styles.earnSubText}>Total earned this month</Text>
          <Text style={styles.earnBig}>$2,847</Text>
          <Text style={styles.earnSubTextGreen}>+$340 this week · 12 active deals</Text>
          
          <View style={styles.earnRow}>
            <View style={styles.earnCard}>
              <Text style={styles.earnCardVal}>18</Text>
              <Text style={styles.earnCardLbl}>Deals done</Text>
            </View>
            <View style={styles.earnCard}>
              <Text style={styles.earnCardVal}>4.2M</Text>
              <Text style={styles.earnCardLbl}>Total views</Text>
            </View>
            <View style={styles.earnCard}>
              <Text style={styles.earnCardVal}>97%</Text>
              <Text style={styles.earnCardLbl}>Success rate</Text>
            </View>
          </View>
        </View>

        <View style={styles.content}>
          <View style={styles.sectionHd}>
            <Text style={styles.sectionHdText}>Active deals</Text>
            <Pressable><Text style={styles.sectionHdLink}>See all</Text></Pressable>
          </View>

          {/* Deal Card 1 - Hot */}
          <View style={[styles.dealCard, styles.dealCardHot]}>
            <View style={styles.dealRowHeader}>
              <View>
                <Text style={styles.dealTitle}>FitLife Pro Community</Text>
                <Text style={styles.dealPayout}>Payout: <Text style={styles.payoutAmount}>$180</Text></Text>
              </View>
              <View style={[styles.badge, styles.badgeGreen]}>
                <Text style={styles.badgeTextGreen}>Publishing</Text>
              </View>
            </View>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: '74%', backgroundColor: Colors.dark.primary }]} />
            </View>
            <View style={styles.progressTextRow}>
              <Text style={styles.progressLabel}>74,200 / 100K views</Text>
              <Text style={styles.progressPercentPurple}>74%</Text>
            </View>
          </View>

          {/* Deal Card 2 */}
          <View style={styles.dealCard}>
            <View style={styles.dealRowHeader}>
              <View>
                <Text style={styles.dealTitle}>TechGrowth Insider</Text>
                <Text style={styles.dealPayout}>Payout: <Text style={styles.payoutAmount}>$250</Text></Text>
              </View>
              <View style={[styles.badge, styles.badgeOrange]}>
                <Text style={styles.badgeTextOrange}>Scheduled</Text>
              </View>
            </View>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: '12%', backgroundColor: Colors.dark.warning }]} />
            </View>
            <View style={styles.progressTextRow}>
              <Text style={styles.progressLabel}>12,100 / 100K views</Text>
              <Text style={styles.progressPercentOrange}>12%</Text>
            </View>
          </View>

          <View style={styles.sectionHd}>
            <Text style={styles.sectionHdText}>Milestone reached!</Text>
          </View>

          {/* Milestone Card */}
          <View style={styles.milestoneCard}>
            <View style={styles.iconBoxGreen}>
              <Text style={{fontSize: 18}}>🎯</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.dealTitle}>CryptoAlpha Club</Text>
              <Text style={styles.milestoneSub}>100K views hit · Ready to submit</Text>
            </View>
            <Pressable style={styles.claimBtn}>
              <Text style={styles.claimBtnText}>Claim</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  earningsHeader: {
    padding: 24,
    paddingTop: 40,
    paddingBottom: 20,
    backgroundColor: '#16162A',
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
  },
  earnSubText: {
    fontSize: 12,
    color: '#9D97FF',
    marginBottom: 4,
    fontWeight: '500',
  },
  earnBig: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#fff',
  },
  earnSubTextGreen: {
    fontSize: 13,
    color: Colors.dark.success,
    marginTop: 6,
    fontWeight: '500',
  },
  earnRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 20,
  },
  earnCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    padding: 12,
  },
  earnCardVal: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  earnCardLbl: {
    fontSize: 11,
    color: '#9D97FF',
    marginTop: 4,
  },
  content: {
    padding: 16,
  },
  sectionHd: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 8,
  },
  sectionHdText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#888',
  },
  sectionHdLink: {
    color: Colors.dark.primary,
    fontSize: 12,
    fontWeight: '600',
  },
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
    alignItems: 'flex-start',
  },
  dealTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  dealPayout: {
    fontSize: 12,
    color: '#888',
  },
  payoutAmount: {
    color: Colors.dark.success,
    fontWeight: 'bold',
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeGreen: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  badgeOrange: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
  },
  badgeTextGreen: {
    fontSize: 11,
    fontWeight: 'bold',
    color: Colors.dark.success,
  },
  badgeTextOrange: {
    fontSize: 11,
    fontWeight: 'bold',
    color: Colors.dark.warning,
  },
  progressBar: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 3,
    marginTop: 16,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressTextRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  progressLabel: {
    fontSize: 11,
    color: '#888',
  },
  progressPercentPurple: {
    fontSize: 11,
    fontWeight: 'bold',
    color: Colors.dark.primary,
  },
  progressPercentOrange: {
    fontSize: 11,
    fontWeight: 'bold',
    color: Colors.dark.warning,
  },
  milestoneCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16201E',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.3)',
    marginBottom: 20,
  },
  iconBoxGreen: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  milestoneSub: {
    fontSize: 12,
    color: Colors.dark.success,
    marginTop: 2,
  },
  claimBtn: {
    backgroundColor: Colors.dark.success,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  claimBtnText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
});
