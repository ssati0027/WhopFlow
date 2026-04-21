import { StyleSheet, Text, View, ScrollView, Pressable, SafeAreaView } from 'react-native';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function SettingsScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Accounts</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.whopCard}>
          <View style={styles.whopIcon}>
            <Text style={styles.whopIconText}>W</Text>
          </View>
          <View style={{ flex: 1, marginLeft: 16 }}>
            <Text style={styles.whopTitle}>Whop Account</Text>
            <Text style={styles.whopSub}>@creator_user · Connected</Text>
          </View>
          <View style={styles.connectedPill}>
            <Text style={styles.connectedText}>Active</Text>
          </View>
        </View>

        <View style={styles.sectionHd}>
          <Text style={styles.sectionHdText}>Social platforms</Text>
          <Pressable><Text style={styles.sectionHdAdd}>+ Add</Text></Pressable>
        </View>

        {/* TikTok */}
        <View style={styles.socialAccount}>
          <View style={[styles.socialIcon, { backgroundColor: '#010101' }]}>
            <FontAwesome name="play" size={14} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.socialTitle}>TikTok</Text>
            <Text style={styles.socialSub}>@creator · 2.1M followers</Text>
          </View>
          <View style={styles.connectedPill}>
            <Text style={styles.connectedText}>Connected</Text>
          </View>
        </View>

        {/* YouTube */}
        <View style={styles.socialAccount}>
          <View style={[styles.socialIcon, { backgroundColor: 'rgba(255, 0, 0, 0.15)' }]}>
            <FontAwesome name="play" size={14} color="#FF0000" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.socialTitle}>YouTube</Text>
            <Text style={styles.socialSub}>Creator channel · 450K subs</Text>
          </View>
          <View style={styles.connectedPill}>
            <Text style={styles.connectedText}>Connected</Text>
          </View>
        </View>

        {/* Instagram */}
        <View style={styles.socialAccount}>
          <View style={[styles.socialIcon, { backgroundColor: 'rgba(225, 48, 108, 0.15)' }]}>
            <FontAwesome name="instagram" size={16} color="#E1306C" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.socialTitle}>Instagram</Text>
            <Text style={styles.socialSub}>@creator_ig · 180K followers</Text>
          </View>
          <View style={styles.connectedPill}>
            <Text style={styles.connectedText}>Connected</Text>
          </View>
        </View>

        {/* Twitter */}
        <View style={styles.socialAccount}>
          <View style={[styles.socialIcon, { backgroundColor: 'rgba(29, 161, 242, 0.15)' }]}>
            <FontAwesome name="twitter" size={16} color="#1DA1F2" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.socialTitle}>Twitter / X</Text>
            <Text style={styles.socialSub}>Not connected</Text>
          </View>
          <Pressable style={styles.connectPill}>
            <Text style={styles.connectText}>+ Connect</Text>
          </Pressable>
        </View>

        {/* Facebook */}
        <View style={styles.socialAccount}>
          <View style={[styles.socialIcon, { backgroundColor: 'rgba(24, 119, 242, 0.15)' }]}>
            <FontAwesome name="facebook" size={16} color="#1877F2" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.socialTitle}>Facebook</Text>
            <Text style={styles.socialSub}>Not connected</Text>
          </View>
          <Pressable style={styles.connectPill}>
            <Text style={styles.connectText}>+ Connect</Text>
          </Pressable>
        </View>

        {/* Plan Info */}
        <View style={styles.planCard}>
          <Text style={styles.planTitle}>Plan: Pro</Text>
          <Text style={styles.planSub}>Unlimited deals · 5 social accounts · Analytics export</Text>
          <Pressable style={styles.upgradeBtn}>
            <Text style={styles.upgradeText}>Upgrade to Enterprise →</Text>
          </Pressable>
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
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  whopCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: 'rgba(108, 99, 255, 0.4)',
    marginBottom: 24,
  },
  whopIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(108, 99, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  whopIconText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.dark.primary,
  },
  whopTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  whopSub: {
    fontSize: 12,
    color: '#9D97FF',
  },
  connectedPill: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  connectedText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: Colors.dark.success,
  },
  sectionHd: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  sectionHdText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#888',
  },
  sectionHdAdd: {
    fontSize: 13,
    fontWeight: 'bold',
    color: Colors.dark.primary,
  },
  socialAccount: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.card,
    borderRadius: 14,
    padding: 14,
    marginHorizontal: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  socialIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  socialTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  socialSub: {
    fontSize: 12,
    color: '#888',
  },
  connectPill: {
    backgroundColor: 'rgba(108, 99, 255, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  connectText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: Colors.dark.primary,
  },
  planCard: {
    backgroundColor: Colors.dark.card,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  planTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 6,
  },
  planSub: {
    fontSize: 12,
    color: '#888',
    marginBottom: 16,
  },
  upgradeBtn: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  upgradeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#9D97FF',
  }
});
