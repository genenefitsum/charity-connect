import { useEffect } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useSession } from '../src/auth/session';
import { PrimaryButton, styles } from '../src/ui/components';

/** Profile screen (FR-009): shows the signed-in account and offers sign-out (FR-007). */
export default function Profile() {
  const router = useRouter();
  const { user, refreshProfile, logout } = useSession();

  useEffect(() => {
    void refreshProfile();
  }, [refreshProfile]);

  if (!user) return <Redirect href="/sign-in" />;

  const onLogout = async () => {
    await logout();
    router.replace('/sign-in');
  };

  const rows: [string, string][] = [
    ['Name', user.displayName],
    ['Telephone', user.phoneNumber],
    ['Email', user.email ?? '—'],
    ['Role', user.role],
    ['Language', user.locale],
  ];

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text style={styles.title}>Your profile</Text>
      <Text style={styles.subtitle}>Account details</Text>

      {rows.map(([label, value]) => (
        <View key={label} style={{ gap: 2 }}>
          <Text style={styles.label}>{label}</Text>
          <Text style={{ fontSize: 16, color: '#0f172a' }}>{value}</Text>
        </View>
      ))}

      <PrimaryButton label="Sign out" onPress={onLogout} />
    </ScrollView>
  );
}
