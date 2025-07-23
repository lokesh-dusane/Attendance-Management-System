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
import { Award, Medal, Star, Crown, CheckCircle2 } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Student, Attendance } from '@/types';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';

interface StudentAttendance {
  student: Student;
  percentage: number;
  presentDays: number;
  totalDays: number;
  streak: number;
}

export default function StudentLeaderboardScreen() {
  const { user } = useAuth();
  const colorScheme = useColorScheme() || 'light';
  const colors = Colors[colorScheme];
  
  const [leaderboard, setLeaderboard] = useState<StudentAttendance[]>([]);
  const [currentStudent, setCurrentStudent] = useState<Student | null>(null);
  const [currentStudentRank, setCurrentStudentRank] = useState<number>(-1);
  const [currentMonth, setCurrentMonth] = useState<string>(
    new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  );
  
  // Load students, current student, and attendance data
  useEffect(() => {
    const loadData = async () => {
      if (!user) return;
      
      try {
        // Load students
        const storedStudents = await AsyncStorage.getItem('@students');
        if (storedStudents) {
          const parsedStudents: Student[] = JSON.parse(storedStudents);
          
          // Find current student
          const student = parsedStudents.find(s => s.email === user.email);
          if (student) {
            setCurrentStudent(student);
          }
          
          // Load attendance records
          const storedAttendance = await AsyncStorage.getItem('@attendance');
          if (storedAttendance) {
            const attendanceRecords: Attendance[] = JSON.parse(storedAttendance);
            
            // Calculate attendance statistics for each student
            const studentStats: StudentAttendance[] = parsedStudents.map(student => {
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
            
            // Find current student rank
            if (student) {
              const rank = sortedStats.findIndex(s => s.student._id === student._id);
              setCurrentStudentRank(rank);
            }
          }
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      }
    };
    
    loadData();
  }, [user]);
  
  // Get medal emoji based on position
  const getMedalEmoji = (position: number): string => {
    switch (position) {
      case 0: return '🥇'; // Gold
      case 1: return '🥈'; // Silver
      case 2: return '🥉'; // Bronze
      default: return '';
    }
  };
  
  // Get achievement badge
  const getAchievementBadge = (studentData: StudentAttendance): { icon: any; label: string; color: string } | null => {
    if (studentData.percentage >= 98) {
      return {
        icon: <Crown size={20} color="#FFD700" />,
        label: 'Perfect Attendance',
        color: '#FFD700',
      };
    } else if (studentData.percentage >= 95) {
      return {
        icon: <Award size={20} color="#4ade80" />,
        label: 'Excellent Attendance',
        color: '#4ade80',
      };
    } else if (studentData.streak >= 10) {
      return {
        icon: <CheckCircle2 size={20} color="#3B82F6" />,
        label: `${studentData.streak} Day Streak`,
        color: '#3B82F6',
      };
    }
    return null;
  };
  
  // Get current student data
  const getCurrentStudentData = (): StudentAttendance | null => {
    if (!currentStudent) return null;
    return leaderboard.find(item => item.student._id === currentStudent._id) || null;
  };
  
  const currentStudentData = getCurrentStudentData();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Attendance Leaderboard</Text>
        <Text style={[styles.subtitle, { color: colors.grey[600] }]}>{currentMonth}</Text>
      </View>
      
      {currentStudentData && (
        <Animated.View entering={FadeIn.duration(500)}>
          <Card style={styles.currentStudentCard}>
            <View style={styles.currentStudentHeader}>
              <Text style={[styles.yourRankingText, { color: colors.text }]}>Your Ranking</Text>
              <View style={[styles.rankBadge, { backgroundColor: colors.primary }]}>
                <Text style={styles.rankText}>
                  {currentStudentRank !== -1 ? currentStudentRank + 1 : '?'}
                  {currentStudentRank < 3 && getMedalEmoji(currentStudentRank)}
                </Text>
              </View>
            </View>
            
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.text }]}>
                  {currentStudentData.percentage.toFixed(1)}%
                </Text>
                <Text style={[styles.statLabel, { color: colors.grey[600] }]}>Attendance</Text>
              </View>
              
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.text }]}>
                  {currentStudentData.presentDays}
                </Text>
                <Text style={[styles.statLabel, { color: colors.grey[600] }]}>Present Days</Text>
              </View>
              
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.text }]}>
                  {currentStudentData.totalDays}
                </Text>
                <Text style={[styles.statLabel, { color: colors.grey[600] }]}>Total Days</Text>
              </View>
            </View>
            
            {currentStudentData.streak > 0 && (
              <View style={[styles.streakContainer, { backgroundColor: colors.primary + '20' }]}>
                <Text style={[styles.streakText, { color: colors.primary }]}>
                  🔥 You have a {currentStudentData.streak} day attendance streak!
                </Text>
              </View>
            )}
            
            {getAchievementBadge(currentStudentData) && (
              <View
                style={[
                  styles.achievementBadge,
                  {
                    backgroundColor:
                      getAchievementBadge(currentStudentData)?.color + '20' || colors.primary + '20',
                  },
                ]}
              >
                {getAchievementBadge(currentStudentData)?.icon}
                <Text
                  style={[
                    styles.achievementText,
                    { color: getAchievementBadge(currentStudentData)?.color || colors.primary },
                  ]}
                >
                  {getAchievementBadge(currentStudentData)?.label}
                </Text>
              </View>
            )}
          </Card>
        </Animated.View>
      )}
      
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Top Performers</Text>
      
      {leaderboard.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={{ color: colors.grey[500], textAlign: 'center' }}>
            No attendance data available for leaderboard
          </Text>
        </View>
      ) : (
        <ScrollView style={styles.rankingList} showsVerticalScrollIndicator={false}>
          {leaderboard.slice(0, 10).map((item, index) => {
            const isCurrentUser = currentStudent && item.student._id === currentStudent._id;
            
            return (
              <Animated.View
                key={item.student._id}
                entering={FadeInDown.delay(index * 100).duration(300)}
              >
                <Card
                  style={[
                    styles.rankingCard,
                    isCurrentUser && {
                      borderColor: colors.primary,
                      borderWidth: 2,
                    },
                  ]}
                >
                  <View style={styles.rankingRow}>
                    <View style={styles.rankPosition}>
                      <Text style={[styles.rankNumber, { color: colors.grey[600] }]}>
                        {index + 1}
                      </Text>
                      <Text style={{ fontSize: 16 }}>{getMedalEmoji(index)}</Text>
                    </View>
                    
                    <View style={styles.studentInfo}>
                      <Text style={[styles.studentName, { color: colors.text }]}>
                        {item.student.fullName}
                        {isCurrentUser && (
                          <Text style={{ color: colors.primary }}> (You)</Text>
                        )}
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
                      
                      {getAchievementBadge(item) && (
                        <View
                          style={[
                            styles.miniAchievementBadge,
                            {
                              backgroundColor: getAchievementBadge(item)?.color + '20' || '',
                            },
                          ]}
                        >
                          {getAchievementBadge(item)?.icon}
                          <Text
                            style={[
                              styles.miniAchievementText,
                              { color: getAchievementBadge(item)?.color || '' },
                            ]}
                            numberOfLines={1}
                          >
                            {getAchievementBadge(item)?.label}
                          </Text>
                        </View>
                      )}
                      
                      {item.streak >= 5 && !getAchievementBadge(item) && (
                        <View
                          style={[
                            styles.miniAchievementBadge,
                            { backgroundColor: colors.primary + '20' },
                          ]}
                        >
                          <Text
                            style={[
                              styles.miniAchievementText,
                              { color: colors.primary },
                            ]}
                            numberOfLines={1}
                          >
                            🔥 {item.streak} days
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </Card>
              </Animated.View>
            );
          })}
          
          {/* Show "Your Ranking" if not in top 10 */}
          {currentStudentRank >= 10 && currentStudentData && (
            <Animated.View
              entering={FadeInDown.delay(1000).duration(300)}
            >
              <Card
                style={[
                  styles.rankingCard,
                  {
                    borderColor: colors.primary,
                    borderWidth: 2,
                    marginTop: 20,
                  },
                ]}
              >
                <View style={styles.rankingRow}>
                  <View style={styles.rankPosition}>
                    <Text style={[styles.rankNumber, { color: colors.grey[600] }]}>
                      {currentStudentRank + 1}
                    </Text>
                  </View>
                  
                  <View style={styles.studentInfo}>
                    <Text style={[styles.studentName, { color: colors.text }]}>
                      {currentStudentData.student.fullName}
                      <Text style={{ color: colors.primary }}> (You)</Text>
                    </Text>
                    <Text style={[styles.studentDetails, { color: colors.grey[600] }]}>
                      {currentStudentData.student.classSection} • Roll: {currentStudentData.student.rollNumber}
                    </Text>
                  </View>
                  
                  <View style={styles.attendanceInfo}>
                    <Text
                      style={[
                        styles.attendancePercentage,
                        {
                          color:
                            currentStudentData.percentage >= 90
                              ? colors.success
                              : currentStudentData.percentage >= 75
                              ? colors.warning
                              : colors.error,
                        },
                      ]}
                    >
                      {currentStudentData.percentage.toFixed(1)}%
                    </Text>
                  </View>
                </View>
              </Card>
            </Animated.View>
          )}
        </ScrollView>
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
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 16,
    marginTop: 4,
  },
  currentStudentCard: {
    marginBottom: 24,
  },
  currentStudentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  yourRankingText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  rankBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rankText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 18,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 14,
    marginTop: 4,
  },
  streakContainer: {
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  streakText: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  achievementBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    borderRadius: 8,
  },
  achievementText: {
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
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
    width: 40,
    alignItems: 'center',
  },
  rankNumber: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  studentInfo: {
    flex: 1,
    paddingHorizontal: 12,
  },
  studentName: {
    fontSize: 16,
    fontWeight: '600',
  },
  studentDetails: {
    fontSize: 12,
    marginTop: 4,
  },
  attendanceInfo: {
    alignItems: 'flex-end',
  },
  attendancePercentage: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  miniAchievementBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 4,
  },
  miniAchievementText: {
    fontSize: 10,
    fontWeight: '600',
    marginLeft: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
});