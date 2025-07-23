import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  useColorScheme,
  Image,
} from 'react-native';
import { useAuth } from '@/context/AuthContext';
import Card from '@/components/ui/Card';
import Colors from '@/constants/Colors';
import { Award, Medal, Star } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Student, Attendance } from '@/types';
import Animated, { FadeInDown } from 'react-native-reanimated';

interface StudentAttendance {
  student: Student;
  percentage: number;
  presentDays: number;
  totalDays: number;
  streak: number;
}

export default function LeaderboardScreen() {
  const { user } = useAuth();
  const colorScheme = useColorScheme() || 'light';
  const colors = Colors[colorScheme];
  
  const [leaderboard, setLeaderboard] = useState<StudentAttendance[]>([]);
  const [currentMonth, setCurrentMonth] = useState<string>(
    new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  );
  
  // Load students and attendance data
  useEffect(() => {
    const calculateLeaderboard = async () => {
      try {
        // Load students
        const storedStudents = await AsyncStorage.getItem('@students');
        if (!storedStudents) return;
        
        const students: Student[] = JSON.parse(storedStudents);
        
        // Load attendance records
        const storedAttendance = await AsyncStorage.getItem('@attendance');
        if (!storedAttendance) return;
        
        const attendanceRecords: Attendance[] = JSON.parse(storedAttendance);
        
        // Calculate attendance statistics for each student
        const studentStats: StudentAttendance[] = students.map(student => {
          // Get all attendance records for this student
          const studentRecords = attendanceRecords.filter(record => 
            record.studentId === student._id
          );
          
          const presentDays = studentRecords.filter(record => 
            record.status === 'present'
          ).length;
          
          const totalDays = studentRecords.length;
          
          // Calculate attendance percentage
          const percentage = totalDays > 0 ? (presentDays / totalDays) * 100 : 0;
          
          // Calculate current streak (consecutive present days)
          let streak = 0;
          const sortedRecords = [...studentRecords].sort((a, b) => 
            new Date(b.date).getTime() - new Date(a.date).getTime()
          );
          
          for (const record of sortedRecords) {
            if (record.status === 'present') {
              streak++;
            } else {
              break;
            }
          }
          
          return {
            student,
            percentage,
            presentDays,
            totalDays,
            streak,
          };
        });
        
        // Sort by attendance percentage (highest first)
        const sortedStats = studentStats.sort((a, b) => b.percentage - a.percentage);
        
        setLeaderboard(sortedStats);
      } catch (error) {
        console.error('Failed to calculate leaderboard:', error);
      }
    };
    
    calculateLeaderboard();
  }, []);
  
  // Get medal color based on position
  const getMedalColor = (position: number): string => {
    switch (position) {
      case 0: return '#FFD700'; // Gold
      case 1: return '#C0C0C0'; // Silver
      case 2: return '#CD7F32'; // Bronze
      default: return colors.grey[400];
    }
  };
  
  // Get badge for attendance percentage
  const getAttendanceBadge = (percentage: number): { icon: any; label: string; color: string } => {
    if (percentage >= 95) {
      return {
        icon: <Award size={20} color="#FFD700" />,
        label: 'Perfect',
        color: '#FFD700',
      };
    } else if (percentage >= 90) {
      return {
        icon: <Star size={20} color="#4ade80" />,
        label: 'Excellent',
        color: '#4ade80',
      };
    } else if (percentage >= 80) {
      return {
        icon: <Star size={20} color="#3B82F6" />,
        label: 'Good',
        color: '#3B82F6',
      };
    } else if (percentage >= 75) {
      return {
        icon: <Star size={20} color="#f97316" />,
        label: 'Average',
        color: '#f97316',
      };
    } else {
      return {
        icon: <Star size={20} color="#ef4444" />,
        label: 'Poor',
        color: '#ef4444',
      };
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Attendance Leaderboard</Text>
      </View>
      
      <View style={styles.monthContainer}>
        <Text style={[styles.monthText, { color: colors.text }]}>{currentMonth}</Text>
      </View>
      
      {leaderboard.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={{ color: colors.grey[500], textAlign: 'center' }}>
            No attendance data available to generate leaderboard
          </Text>
        </View>
      ) : (
        <>
          {/* Top 3 Students */}
          <View style={styles.topStudentsContainer}>
            {leaderboard.slice(0, 3).map((item, index) => (
              <Animated.View
                key={item.student._id}
                entering={FadeInDown.delay(index * 200).duration(500)}
                style={[
                  styles.topStudentCard,
                  index === 1 && { top: 20 },
                  index === 2 && { top: 20 },
                  { opacity: 1 - index * 0.1 },
                ]}
              >
                <View
                  style={[
                    styles.rankBadge,
                    { backgroundColor: getMedalColor(index) },
                  ]}
                >
                  <Text style={styles.rankText}>{index + 1}</Text>
                </View>
                <View style={styles.topStudentInfo}>
                  <Text style={[styles.topStudentName, { color: colors.text }]}>
                    {item.student.fullName}
                  </Text>
                  <Text style={[styles.topStudentClass, { color: colors.grey[600] }]}>
                    {item.student.classSection}
                  </Text>
                  <View style={styles.percentageRow}>
                    <Text
                      style={[
                        styles.percentageText,
                        {
                          color:
                            item.percentage >= 90
                              ? colors.success
                              : item.percentage >= 75
                              ? colors.warning
                              : colors.error,
                        },
                      ]}
                    >
                      {item.percentage.toFixed(1)}%
                    </Text>
                    {item.streak > 0 && (
                      <View style={[styles.streakBadge, { backgroundColor: colors.primary + '20' }]}>
                        <Text style={[styles.streakText, { color: colors.primary }]}>
                          🔥 {item.streak} day streak
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              </Animated.View>
            ))}
          </View>
          
          <Text style={[styles.rankingTitle, { color: colors.text }]}>Class Ranking</Text>
          
          <ScrollView style={styles.rankingList} showsVerticalScrollIndicator={false}>
            {leaderboard.map((item, index) => (
              <Animated.View
                key={item.student._id}
                entering={FadeInDown.delay(200 + index * 100).duration(300)}
              >
                <Card style={styles.rankingCard}>
                  <View style={styles.rankingRow}>
                    <View style={styles.rankPosition}>
                      <Text
                        style={[
                          styles.rankNumber,
                          { color: index < 3 ? getMedalColor(index) : colors.text },
                        ]}
                      >
                        {index + 1}
                      </Text>
                    </View>
                    
                    <View style={styles.studentInfo}>
                      <Text style={[styles.studentName, { color: colors.text }]}>
                        {item.student.fullName}
                      </Text>
                      <Text style={[styles.studentDetails, { color: colors.grey[600] }]}>
                        {item.student.classSection} • Roll: {item.student.rollNumber}
                      </Text>
                    </View>
                    
                    <View style={styles.attendanceInfo}>
                      <Text
                        style={[
                          styles.attendancePercentage,
                          {
                            color:
                              item.percentage >= 90
                                ? colors.success
                                : item.percentage >= 75
                                ? colors.warning
                                : colors.error,
                          },
                        ]}
                      >
                        {item.percentage.toFixed(1)}%
                      </Text>
                      <View
                        style={[
                          styles.badgeContainer,
                          {
                            backgroundColor: getAttendanceBadge(item.percentage).color + '20',
                          },
                        ]}
                      >
                        {getAttendanceBadge(item.percentage).icon}
                        <Text
                          style={[
                            styles.badgeText,
                            { color: getAttendanceBadge(item.percentage).color },
                          ]}
                        >
                          {getAttendanceBadge(item.percentage).label}
                        </Text>
                      </View>
                    </View>
                  </View>
                </Card>
              </Animated.View>
            ))}
          </ScrollView>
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
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  monthContainer: {
    marginBottom: 24,
  },
  monthText: {
    fontSize: 18,
    fontWeight: '500',
  },
  topStudentsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 40,
    position: 'relative',
    height: 180,
  },
  topStudentCard: {
    width: '30%',
    alignItems: 'center',
    position: 'absolute',
  },
  rankBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  rankText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 18,
  },
  topStudentInfo: {
    alignItems: 'center',
  },
  topStudentName: {
    fontWeight: 'bold',
    fontSize: 16,
    textAlign: 'center',
  },
  topStudentClass: {
    fontSize: 14,
    marginTop: 4,
    textAlign: 'center',
  },
  percentageRow: {
    alignItems: 'center',
    marginTop: 8,
  },
  percentageText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  streakBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 4,
  },
  streakText: {
    fontSize: 12,
    fontWeight: '500',
  },
  rankingTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  rankingList: {
    flex: 1,
  },
  rankingCard: {
    marginBottom: 12,
  },
  rankingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rankPosition: {
    width: 30,
    marginRight: 8,
  },
  rankNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  studentInfo: {
    flex: 1,
  },
  studentName: {
    fontWeight: '600',
    fontSize: 16,
    marginBottom: 4,
  },
  studentDetails: {
    fontSize: 12,
  },
  attendanceInfo: {
    alignItems: 'flex-end',
  },
  attendancePercentage: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  badgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
});