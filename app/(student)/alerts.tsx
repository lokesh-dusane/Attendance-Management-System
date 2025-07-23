import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  useColorScheme,
} from 'react-native';
import { useAuth } from '@/context/AuthContext';
import Card from '@/components/ui/Card';
import Colors from '@/constants/Colors';
import { BellRing, AlertTriangle, Info, CheckCircle, CalendarDays } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Student, Attendance } from '@/types';
import Animated, { FadeInDown, FadeInRight } from 'react-native-reanimated';

interface Alert {
  id: string;
  type: 'warning' | 'info' | 'success';
  title: string;
  message: string;
  date: Date;
}

export default function StudentAlertsScreen() {
  const { user } = useAuth();
  const colorScheme = useColorScheme() || 'light';
  const colors = Colors[colorScheme];
  
  const [student, setStudent] = useState<Student | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [attendanceData, setAttendanceData] = useState<{
    percentage: number;
    consecutiveAbsences: number;
  } | null>(null);
  
  // Load student data and generate alerts
  useEffect(() => {
    const loadData = async () => {
      if (!user) return;
      
      try {
        // Load students
        const storedStudents = await AsyncStorage.getItem('@students');
        if (storedStudents) {
          const students = JSON.parse(storedStudents);
          // Find student with matching email
          const currentStudent = students.find(
            (s: Student) => s.email === user.email
          );
          
          if (currentStudent) {
            setStudent(currentStudent);
            
            // Load attendance records
            const storedAttendance = await AsyncStorage.getItem('@attendance');
            if (storedAttendance) {
              const attendance = JSON.parse(storedAttendance);
              
              // Filter records for current student
              const studentRecords = attendance.filter(
                (record: Attendance) => record.studentId === currentStudent._id
              );
              
              // Calculate attendance percentage
              const totalDays = studentRecords.length;
              const presentDays = studentRecords.filter(
                (record: Attendance) => record.status === 'present'
              ).length;
              
              const percentage = totalDays > 0 ? (presentDays / totalDays) * 100 : 0;
              
              // Calculate consecutive absences
              let maxConsecutiveAbsences = 0;
              let currentStreak = 0;
              
              // Sort records by date (newest first)
              const sortedRecords = [...studentRecords].sort(
                (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
              );
              
              for (const record of sortedRecords) {
                if (record.status === 'absent') {
                  currentStreak++;
                  maxConsecutiveAbsences = Math.max(maxConsecutiveAbsences, currentStreak);
                } else {
                  currentStreak = 0;
                }
              }
              
              setAttendanceData({
                percentage,
                consecutiveAbsences: maxConsecutiveAbsences,
              });
              
              // Generate alerts based on attendance data
              const newAlerts: Alert[] = [];
              
              // Warning for low attendance
              if (percentage < 75) {
                newAlerts.push({
                  id: '1',
                  type: 'warning',
                  title: 'Low Attendance Alert',
                  message: `Your attendance is ${percentage.toFixed(1)}%, which is below the required 75%. Please improve your attendance to avoid academic penalties.`,
                  date: new Date(),
                });
              }
              
              // Warning for consecutive absences
              if (maxConsecutiveAbsences >= 3) {
                newAlerts.push({
                  id: '2',
                  type: 'warning',
                  title: 'Consecutive Absences',
                  message: `You have been absent for ${maxConsecutiveAbsences} consecutive days. Prolonged absence may affect your academic performance.`,
                  date: new Date(),
                });
              }
              
              // Info for good attendance
              if (percentage >= 90) {
                newAlerts.push({
                  id: '3',
                  type: 'success',
                  title: 'Excellent Attendance',
                  message: `Congratulations! You have maintained ${percentage.toFixed(1)}% attendance. Keep up the good work!`,
                  date: new Date(),
                });
              }
              
              // General info
              newAlerts.push({
                id: '4',
                type: 'info',
                title: 'Attendance Reminder',
                message: 'Remember to maintain at least 75% attendance throughout the semester to qualify for examinations.',
                date: new Date(),
              });
              
              setAlerts(newAlerts);
            }
          }
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      }
    };
    
    loadData();
  }, [user]);
  
  // Get icon for alert type
  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'warning':
        return <AlertTriangle size={24} color={colors.warning} />;
      case 'success':
        return <CheckCircle size={24} color={colors.success} />;
      case 'info':
      default:
        return <Info size={24} color={colors.primary} />;
    }
  };
  
  // Get background color for alert type
  const getAlertBackground = (type: string): string => {
    switch (type) {
      case 'warning':
        return colors.warning + '15';
      case 'success':
        return colors.success + '15';
      case 'info':
      default:
        return colors.primary + '15';
    }
  };
  
  // Get text color for alert type
  const getAlertColor = (type: string): string => {
    switch (type) {
      case 'warning':
        return colors.warning;
      case 'success':
        return colors.success;
      case 'info':
      default:
        return colors.primary;
    }
  };
  
  // Format date for display
  const formatDate = (date: Date): string => {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Alerts & Notifications</Text>
      </View>
      
      {!student || !attendanceData ? (
        <View style={styles.loadingContainer}>
          <Text style={{ color: colors.grey[500] }}>Loading alerts...</Text>
        </View>
      ) : (
        <>
          <Animated.View entering={FadeInDown.duration(500)}>
            <Card style={[styles.attendanceCard, attendanceData.percentage < 75 ? { borderColor: colors.error, borderWidth: 1 } : {}]}>
              <View style={styles.attendanceHeader}>
                <View>
                  <Text style={[styles.attendanceTitle, { color: colors.text }]}>
                    Your Attendance Status
                  </Text>
                  <Text style={[styles.attendanceSubtitle, { color: colors.grey[600] }]}>
                    Current Academic Session
                  </Text>
                </View>
                <CalendarDays size={24} color={colors.primary} />
              </View>
              
              <View style={styles.attendanceBody}>
                <View
                  style={[
                    styles.percentageContainer,
                    {
                      backgroundColor:
                        attendanceData.percentage >= 90
                          ? colors.success + '20'
                          : attendanceData.percentage >= 75
                          ? colors.warning + '20'
                          : colors.error + '20',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.percentageText,
                      {
                        color:
                          attendanceData.percentage >= 90
                            ? colors.success
                            : attendanceData.percentage >= 75
                            ? colors.warning
                            : colors.error,
                      },
                    ]}
                  >
                    {attendanceData.percentage.toFixed(1)}%
                  </Text>
                </View>
                
                <View style={styles.attendanceStatus}>
                  {attendanceData.percentage < 75 ? (
                    <>
                      <Text style={[styles.attendanceStatusTitle, { color: colors.error }]}>
                        Attendance Warning
                      </Text>
                      <Text style={[styles.attendanceStatusMessage, { color: colors.text }]}>
                        Your attendance is below the required 75%. You need to improve your attendance to avoid academic penalties.
                      </Text>
                    </>
                  ) : (
                    <>
                      <Text
                        style={[
                          styles.attendanceStatusTitle,
                          {
                            color:
                              attendanceData.percentage >= 90 ? colors.success : colors.warning,
                          },
                        ]}
                      >
                        {attendanceData.percentage >= 90
                          ? 'Good Standing'
                          : 'Satisfactory'}
                      </Text>
                      <Text style={[styles.attendanceStatusMessage, { color: colors.text }]}>
                        {attendanceData.percentage >= 90
                          ? 'Excellent! Your attendance is well above the required minimum.'
                          : 'Your attendance meets the minimum requirement, but try to improve it further.'}
                      </Text>
                    </>
                  )}
                </View>
              </View>
              
              {attendanceData.percentage < 75 && (
                <View style={[styles.warningContainer, { backgroundColor: colors.error + '10' }]}>
                  <AlertTriangle size={20} color={colors.error} />
                  <Text style={[styles.warningText, { color: colors.error }]}>
                    You need at least {(0.75 * (attendanceData.percentage < 1 ? 1 : 0)).toFixed(0)} more present days to reach 75% attendance
                  </Text>
                </View>
              )}
            </Card>
          </Animated.View>
          
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Notifications</Text>
          
          <ScrollView style={styles.alertsList} showsVerticalScrollIndicator={false}>
            {alerts.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={{ color: colors.grey[500], textAlign: 'center' }}>
                  No alerts or notifications
                </Text>
              </View>
            ) : (
              alerts.map((alert, index) => (
                <Animated.View
                  key={alert.id}
                  entering={FadeInRight.delay(300 + index * 100).duration(300)}
                >
                  <Card
                    style={[
                      styles.alertCard,
                      { backgroundColor: getAlertBackground(alert.type) },
                    ]}
                  >
                    <View style={styles.alertHeader}>
                      <View style={styles.alertTitleContainer}>
                        {getAlertIcon(alert.type)}
                        <Text
                          style={[
                            styles.alertTitle,
                            { color: getAlertColor(alert.type) },
                          ]}
                        >
                          {alert.title}
                        </Text>
                      </View>
                      <Text style={[styles.alertDate, { color: colors.grey[600] }]}>
                        {formatDate(alert.date)}
                      </Text>
                    </View>
                    <Text style={[styles.alertMessage, { color: colors.text }]}>
                      {alert.message}
                    </Text>
                  </Card>
                </Animated.View>
              ))
            )}
          </ScrollView>
          
          <Card style={styles.tipsCard}>
            <Text style={[styles.tipsTitle, { color: colors.text }]}>
              Tips for Maintaining Good Attendance
            </Text>
            <View style={styles.tipItem}>
              <CheckCircle size={16} color={colors.success} />
              <Text style={[styles.tipText, { color: colors.text }]}>
                Prepare for class the night before
              </Text>
            </View>
            <View style={styles.tipItem}>
              <CheckCircle size={16} color={colors.success} />
              <Text style={[styles.tipText, { color: colors.text }]}>
                Set multiple alarms to avoid oversleeping
              </Text>
            </View>
            <View style={styles.tipItem}>
              <CheckCircle size={16} color={colors.success} />
              <Text style={[styles.tipText, { color: colors.text }]}>
                Apply for leave in advance when you know you'll be absent
              </Text>
            </View>
          </Card>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  header: {
    marginTop: 60,
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  attendanceCard: {
    marginBottom: 24,
  },
  attendanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  attendanceTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  attendanceSubtitle: {
    fontSize: 14,
    marginTop: 4,
  },
  attendanceBody: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  percentageContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  percentageText: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  attendanceStatus: {
    flex: 1,
  },
  attendanceStatusTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  attendanceStatusMessage: {
    fontSize: 14,
    lineHeight: 20,
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
  },
  warningText: {
    marginLeft: 8,
    fontSize: 14,
    flex: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  alertsList: {
    flex: 1,
    marginBottom: 16,
  },
  alertCard: {
    marginBottom: 12,
  },
  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  alertTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  alertDate: {
    fontSize: 12,
  },
  alertMessage: {
    fontSize: 14,
    lineHeight: 20,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  tipsCard: {
    marginBottom: 20,
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  tipText: {
    marginLeft: 8,
    fontSize: 14,
  },
});