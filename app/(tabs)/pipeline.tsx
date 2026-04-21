import { StyleSheet, Text, View, ScrollView, Pressable, SafeAreaView } from 'react-native';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function PipelineScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Pipeline</Text>
        <Pressable style={styles.iconBtn}>
          <FontAwesome name="plus" size={16} color="#fff" />
        </Pressable>
      </View>

      <View style={styles.statRow}>
        <View style={styles.statCard}>
          <Text style={[styles.statVal, { color: Colors.dark.primary }]}>3</Text>
          <Text style={styles.statLbl}>Downloading</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statVal, { color: Colors.dark.warning }]}>5</Text>
          <Text style={styles.statLbl}>Scheduled</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statVal, { color: Colors.dark.success }]}>4</Text>
          <Text style={styles.statLbl}>Live</Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.sectionHd}>
          <Text style={styles.sectionHdText}>Queue (8 items)</Text>
          <Pressable><Text style={styles.sectionHdLink}>Pause all</Text></Pressable>
        </View>

        {/* Downloading Item */}
        <View style={[styles.queueItem, styles.queueDownloading]}>
          <View style={styles.queueHeaderRow}>
            <View style={[styles.iconBox, { backgroundColor: 'rgba(108, 99, 255, 0.2)' }]}>
              <FontAwesome name="arrow-down" size={14} color={Colors.dark.primary} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.queueTitle}>FitLife_promo_60s.mp4</Text>
              <Text style={styles.queueSub}>Downloading from Whop · 68%</Text>
            </View>
            <Text style={styles.queueSize}>84MB</Text>
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: '68%', backgroundColor: Colors.dark.primary }]} />
          </View>
        </View>

        {/* Scheduled Item */}
        <View style={styles.queueItem}>
          <View style={styles.queueHeaderRow}>
            <View style={[styles.iconBox, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]}>
              <FontAwesome name="calendar" size={14} color={Colors.dark.warning} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.queueTitle}>TechGrowth_ad_v2.mp4</Text>
              <Text style={styles.queueSub}>Posting in 2h 14m · TikTok + YT</Text>
            </View>
            <Text style={[styles.queueSize, { color: Colors.dark.warning }]}>Ready</Text>
          </View>
          <View style={styles.platformTags}>
            <View style={[styles.platformTag, { backgroundColor: '#010101' }]}><Text style={styles.platformTagText}>TT</Text></View>
            <View style={[styles.platformTag, { backgroundColor: '#FF0000' }]}><Text style={styles.platformTagText}>YT</Text></View>
            <View style={[styles.platformTag, { backgroundColor: 'rgba(225, 48, 108, 0.15)' }]}><Text style={[styles.platformTagText, { color: '#E1306C' }]}>IG</Text></View>
          </View>
        </View>

        {/* Live Item */}
        <View style={styles.queueItem}>
          <View style={styles.queueHeaderRow}>
            <View style={[styles.iconBox, { backgroundColor: 'rgba(52, 211, 153, 0.15)' }]}>
              <FontAwesome name="check" size={14} color={Colors.dark.success} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.queueTitle}>CryptoAlpha_promo.mp4</Text>
              <Text style={[styles.queueSub, { color: Colors.dark.success }]}>Published · Tracking views</Text>
            </View>
            <Text style={styles.queueSizeGrey}>3 platforms</Text>
          </View>
        </View>

        <View style={styles.sectionHd}>
          <Text style={styles.sectionHdText}>Completed today</Text>
        </View>

        {/* Completed Item */}
        <View style={[styles.queueItem, styles.queueCompleted]}>
          <View style={styles.queueHeaderRow}>
            <View style={[styles.iconBox, { backgroundColor: 'rgba(255,255,255,0.05)' }]}>
              <FontAwesome name="money" size={14} color="#888" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.queueTitle}>MindsetGuru promo</Text>
              <Text style={[styles.queueSub, { color: Colors.dark.success }]}>Paid · $240 received</Text>
            </View>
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
    paddingBottom: 16,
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
  statRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    alignItems: 'center',
  },
  statVal: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statLbl: {
    fontSize: 11,
    color: '#888',
    marginTop: 4,
  },
  sectionHd: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 12,
    marginTop: 8,
  },
  sectionHdText: { color: '#888', fontSize: 13, fontWeight: '600' },
  sectionHdLink: { color: Colors.dark.primary, fontSize: 12, fontWeight: '600' },
  queueItem: {
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  queueDownloading: {
    borderColor: 'rgba(108, 99, 255, 0.4)',
  },
  queueCompleted: {
    opacity: 0.7,
  },
  queueHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  queueTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 2,
  },
  queueSub: {
    fontSize: 11,
    color: '#888',
  },
  queueSize: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#9D97FF',
  },
  queueSizeGrey: {
    fontSize: 11,
    color: '#888',
  },
  progressBar: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 2,
    marginTop: 12,
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  platformTags: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  platformTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  platformTagText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#fff',
  }
});
