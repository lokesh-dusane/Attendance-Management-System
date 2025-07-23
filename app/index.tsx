import React, { useEffect } from 'react';
import { StyleSheet, Text, View, Image, useColorScheme } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import Button from '@/components/ui/Button';
import Colors from '@/constants/Colors';
import { UserRound, School, ClipboardCheck } from 'lucide-react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

export default function HomeScreen() {
  const { isAuthenticated, role } = useAuth();
  const colorScheme = useColorScheme() || 'light';
  const colors = Colors[colorScheme];

  useEffect(() => {
    if (isAuthenticated) {
      if (role === 'teacher') {
        router.replace('/(teacher)');
      } else if (role === 'student') {
        router.replace('/(student)');
      }
    }
  }, [isAuthenticated, role]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Animated.View entering={FadeInUp.delay(300).duration(1000)} style={styles.logoContainer}>
        <ClipboardCheck size={80} color={colors.primary} />
        <Text style={[styles.title, { color: colors.text }]}>Attendify</Text>
        <Text style={[styles.subtitle, { color: colors.grey[500] }]}>
          Advanced Attendance Management
        </Text>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(600).duration(1000)} style={styles.featureContainer}>
        <View style={styles.featureRow}>
          <View style={[styles.featureItem, { backgroundColor: colors.grey[100] }]}>
            <UserRound size={24} color={colors.primary} />
            <Text style={[styles.featureText, { color: colors.text }]}>
              Role-based Access
            </Text>
          </View>
          <View style={[styles.featureItem, { backgroundColor: colors.grey[100] }]}>
            <School size={24} color={colors.secondary} />
            <Text style={[styles.featureText, { color: colors.text }]}>
              Student Management
            </Text>
          </View>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInUp.delay(900).duration(1000)} style={styles.buttonContainer}>
        <Button
          title="Teacher Login"
          onPress={() => router.push('/(auth)/login?role=teacher')}
          variant="primary"
          style={styles.button}
        />
        <Button
          title="Student Login"
          onPress={() => router.push('/(auth)/login?role=student')}
          variant="outline"
          style={styles.button}
        />
        <Text style={[styles.registerText, { color: colors.grey[600] }]}>
          Don't have an account?{' '}
          <Text
            style={{ color: colors.primary, fontWeight: 'bold' }}
            onPress={() => router.push('/(auth)/register')}
          >
            Register
          </Text>
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
  },
  logoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 60,
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: 16,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginTop: 16,
  },
  subtitle: {
    fontSize: 16,
    marginTop: 8,
    textAlign: 'center',
  },
  featureContainer: {
    width: '100%',
    paddingHorizontal: 20,
  },
  featureRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    padding: 16,
    borderRadius: 12,
    width: '48%',
  },
  featureText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '500',
  },
  buttonContainer: {
    width: '100%',
    marginBottom: 40,
  },
  button: {
    width: '100%',
    marginBottom: 16,
  },
  registerText: {
    textAlign: 'center',
    marginTop: 8,
  },
});