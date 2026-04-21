import { StyleSheet, Text, View, ScrollView, Pressable, SafeAreaView } from 'react-native';
import Colors from '@/constants/Colors';

export default function AnalyticsScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.earningsHeader}>
          <Text style={styles.earnSubText}>Total views (all deals)</Text>
          <Text style={styles.earnBig}>4.2M</Text>
          <Text style={styles.earnSubTextGreen}>+840K this week · across 3 platforms</Text>
          
          <View style={styles.earnRow}>
            <View style={styles.earnCard}>
              <Text style={styles.earnCardVal}>$2,847</Text>
              <Text style={styles.earnCardLbl}>Earned</Text>
            </View>
            <View style={styles.earnCard}>
              <Text style={styles.earnCardVal}>$640</Text>
              <Text style={styles.earnCardLbl}>Pending</Text>
            </View>
          </View>
        </View>

        <View style={styles.content}>
          <View style={styles.chartCard}>
            <Text style={styles.chartTitle}>Views by platform (this week)</Text>
            
            <View style={styles.platformRow}>
              <View style={styles.platformHeader}>
                <Text style={styles.platformName}>TikTok</Text>
                <Text style={styles.platformViews}>520K</Text>
              </View>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: '82%', backgroundColor: '#010101', borderWidth: 1, borderColor: '#444' }]} />
              </View>
            </View>

            <View style={styles.platformRow}>
              <View style={styles.platformHeader}>
                <Text style={styles.platformName}>YouTube</Text>
                <Text style={styles.platformViews}>220K</Text>
              </View>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: '35%', backgroundColor: '#FF0000' }]} />
              </View>
            </View>

            <View style={styles.platformRow}>
              <View style={styles.platformHeader}>
                <Text style={styles.platformName}>Instagram</Text>
                <Text style={styles.platformViews}>100K</Text>
              </View>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: '16%', backgroundColor: '#E1306C' }]} />
              </View>
            </View>
          </View>

          <View style={styles.sectionHd}>
            <Text style={styles.sectionHdText}>Deals ready to claim</Text>
          </View>

          <View style={styles.claimCard}>
            <View style={styles.claimHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.claimTitle}>CryptoAlpha Club</Text>
                <Text style={styles.claimSub}>101,200 views · Target: 100K ✓</Text>
              </View>
              <Text style={styles.claimPrice}>$180</Text>
            </View>
            <Pressable style={styles.claimBtn}>
              <Text style={styles.claimBtnText}>Submit Analytics & Claim Payment</Text>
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
    paddingBottom: 24,
    backgroundColor: '#0d2015',
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
  },
  earnSubText: {
    fontSize: 12,
    color: Colors.dark.success,
    marginBottom: 4,
    fontWeight: '500',
  },
  earnBig: {
    fontSize: 44,
    fontWeight: 'bold',
    color: '#fff',
  },
  earnSubTextGreen: {
    fontSize: 13,
    color: '#6EE7B7',
    marginTop: 6,
    fontWeight: '500',
  },
  earnRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 24,
  },
  earnCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    padding: 16,
  },
  earnCardVal: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  earnCardLbl: {
    fontSize: 12,
    color: '#6EE7B7',
    marginTop: 4,
    fontWeight: '600',
  },
  content: {
    padding: 16,
  },
  chartCard: {
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    marginBottom: 20,
  },
  chartTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9D97FF',
    marginBottom: 16,
  },
  platformRow: {
    marginBottom: 12,
  },
  platformHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  platformName: {
    fontSize: 12,
    color: '#888',
  },
  platformViews: {
    fontSize: 12,
    color: '#fff',
    fontWeight: 'bold',
  },
  progressBar: {
    height: 6,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 3,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  sectionHd: {
    marginBottom: 12,
  },
  sectionHdText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#888',
  },
  claimCard: {
    backgroundColor: '#16201E',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.4)',
  },
  claimHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  claimTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  claimSub: {
    fontSize: 12,
    color: Colors.dark.success,
  },
  claimPrice: {
    fontSize: 22,
    fontWeight: 'bold',
    color: Colors.dark.success,
  },
  claimBtn: {
    backgroundColor: Colors.dark.success,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  claimBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  }
});
