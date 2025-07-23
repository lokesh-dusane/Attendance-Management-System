import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  useColorScheme,
  TouchableOpacity,
} from 'react-native';
import { useAuth } from '@/context/AuthContext';
import Card from '@/components/ui/Card';
import Colors from '@/constants/Colors';
import Layout from '@/constants/Layout';
import { Calendar, Filter, PieChart, BarChart3 } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Student, Attendance, UserRole } from '@/types';
import Animated, { FadeIn, FadeInRight } from 'react-native-reanimated';
import { LineChart } from 'react-native-chart-kit';

export default function StudentDashboardScreen() {
  const { user } = useAuth();
  const colorScheme = useColorScheme() || 'light';
  const colors = Colors[colorScheme];

  const [student, setStudent] = useState<Student | null>(null);
  const [attendanceRecords, setAttendanceRecords] = useState<Attendance[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [viewType, setViewType] = useState<'monthly' | 'yearly'>('monthly');

  // Load student data and attendance records
  useEffect(() => {
    const loadData = async () => {
      if (!user) return;

      try {
        // Load students to find the current student
        const storedStudents = await AsyncStorage.getItem('@students');
        if (storedStudents) {
          const students = JSON.parse(storedStudents);
          // Find student with matching email
          const currentStudent = students.find(
            (s: Student) => s.email === user.email
          );
          
          if (currentStudent) {
            setStudent(currentStudent);
          }
        }

        // Load attendance records
        const storedAttendance = await AsyncStorage.getItem('@attendance');
        if (storedAttendance) {
          const attendance = JSON.parse(storedAttendance);
          setAttendanceRecords(attendance);
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      }
    };

    loadData();
  }, [user]);

  // Get student's attendance records
  const getStudentAttendance = () => {
    if (!student) return [];
    return attendanceRecords.filter((record) => record.studentId === student._id);
  };

  // Filter attendance by selected month and year
  const getFilteredAttendance = () => {
    const studentRecords = getStudentAttendance();
    
    return studentRecords.filter((record) => {
      const recordDate = new Date(record.date);
      if (viewType === 'monthly') {
        return (
          recordDate.getMonth() === selectedMonth &&
          recordDate.getFullYear() === selectedYear
        );
      } else {
        return recordDate.getFullYear() === selectedYear;
      }
    });
  };

  // Calculate attendance statistics
  const getAttendanceStats = () => {
    const filteredRecords = getFilteredAttendance();
    const totalDays = filteredRecords.length;
    const presentDays = filteredRecords.filter(
      (record) => record.status === 'present'
    ).length;
    const percentage = totalDays > 0 ? (presentDays / totalDays) * 100 : 0;

    return {
      totalDays,
      presentDays,
      absentDays: totalDays - presentDays,
      percentage,
    };
  };

  // Get monthly attendance data for chart
  const getMonthlyChartData = () => {
    if (!student) return null;

    const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const data = Array(daysInMonth).fill(null);
    
    const studentRecords = getStudentAttendance();
    
    for (const record of studentRecords) {
      const recordDate = new Date(record.date);
      if (
        recordDate.getMonth() === selectedMonth &&
        recordDate.getFullYear() === selectedYear
      ) {
        const day = recordDate.getDate() - 1; // 0-indexed
        data[day] = record.status === 'present' ? 1 : 0;
      }
    }

    // Group data into weeks
    const weeks: number[] = [];
    for (let i = 0; i < daysInMonth; i += 7) {
      const week = data.slice(i, i + 7);
      const presentCount = week.filter((day) => day === 1).length;
      const totalDays = week.filter((day) => day !== null).length;
      weeks.push(totalDays > 0 ? (presentCount / totalDays) * 100 : 0);
    }

    const labels = Array.from({ length: weeks.length }, (_, i) => `W${i + 1}`);

    return {
      labels,
      datasets: [
        {
          data: weeks,
          color: () => colors.primary,
          strokeWidth: 2,
        },
      ],
    };
  };

  // Get yearly attendance data for chart
  const getYearlyChartData = () => {
    if (!student) return null;

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyData = Array(12).fill(0).map(() => ({ present: 0, total: 0 }));
    
    const studentRecords = getStudentAttendance();
    
    for (const record of studentRecords) {
      const recordDate = new Date(record.date);
      if (recordDate.getFullYear() === selectedYear) {
        const month = recordDate.getMonth();
        monthlyData[month].total++;
        if (record.status === 'present') {
          monthlyData[month].present++;
        }
      }
    }

    const percentages = monthlyData.map((month) => 
      month.total > 0 ? (month.present / month.total) * 100 : 0
    );

    return {
      labels: monthNames,
      datasets: [
        {
          data: percentages,
          color: () => colors.primary,
          strokeWidth: 2,
        },
      ],
    };
  };

  const chartConfig = {
    backgroundGradientFrom: colors.background,
    backgroundGradientTo: colors.background,
    decimalPlaces: 0,
    color: () => colors.primary,
    labelColor: () => colors.grey[500],
    propsForDots: {
      r: "4",
      strokeWidth: "2",
      stroke: colors.primary
    },
  };

  const stats = getAttendanceStats();
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const chartData = viewType === 'monthly' ? getMonthlyChartData() : getYearlyChartData();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.greeting, { color: colors.text }]}>
          Hello, {student?.fullName || 'Student'}
        </Text>
        <Text style={[styles.subtitle, { color: colors.grey[600] }]}>
          {student?.classSection || 'Loading class...'}
        </Text>
      </View>

      {!student ? (
        <View style={styles.loadingContainer}>
          <Text style={{ color: colors.grey[500] }}>Loading your data...</Text>
        </View>
      ) : (
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <Animated.View entering={FadeIn.duration(500)}>
            <Card style={styles.statsCard}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                Attendance Summary
              </Text>
              
              <View style={styles.periodSelector}>
                <TouchableOpacity
                  style={[
                    styles.periodOption,
                    viewType === 'monthly' && { 
                      backgroundColor: colors.primary,
                      borderColor: colors.primary 
                    },
                  ]}
                  onPress={() => setViewType('monthly')}
                >
                  <Text
                    style={[
                      styles.periodText,
                      { color: viewType === 'monthly' ? '#FFFFFF' : colors.text },
                    ]}
                  >
                    Monthly
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.periodOption,
                    viewType === 'yearly' && { 
                      backgroundColor: colors.primary,
                      borderColor: colors.primary 
                    },
                  ]}
                  onPress={() => setViewType('yearly')}
                >
                  <Text
                    style={[
                      styles.periodText,
                      { color: viewType === 'yearly' ? '#FFFFFF' : colors.text },
                    ]}
                  >
                    Yearly
                  </Text>
                </TouchableOpacity>
              </View>
              
              {viewType === 'monthly' && (
                <View style={styles.monthSelector}>
                  <TouchableOpacity
                    onPress={() => {
                      if (selectedMonth === 0) {
                        setSelectedMonth(11);
                        setSelectedYear(selectedYear - 1);
                      } else {
                        setSelectedMonth(selectedMonth - 1);
                      }
                    }}
                  >
                    <Text style={{ color: colors.primary }}>◀</Text>
                  </TouchableOpacity>
                  <Text style={[styles.monthYear, { color: colors.text }]}>
                    {monthNames[selectedMonth]} {selectedYear}
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      if (selectedMonth === 11) {
                        setSelectedMonth(0);
                        setSelectedYear(selectedYear + 1);
                      } else {
                        setSelectedMonth(selectedMonth + 1);
                      }
                    }}
                  >
                    <Text style={{ color: colors.primary }}>▶</Text>
                  </TouchableOpacity>
                </View>
              )}
              
              {viewType === 'yearly' && (
                <View style={styles.monthSelector}>
                  <TouchableOpacity
                    onPress={() => setSelectedYear(selectedYear - 1)}
                  >
                    <Text style={{ color: colors.primary }}>◀</Text>
                  </TouchableOpacity>
                  <Text style={[styles.monthYear, { color: colors.text }]}>
                    {selectedYear}
                  </Text>
                  <TouchableOpacity
                    onPress={() => setSelectedYear(selectedYear + 1)}
                  >
                    <Text style={{ color: colors.primary }}>▶</Text>
                  </TouchableOpacity>
                </View>
              )}

              <View style={styles.percentageContainer}>
                <View style={styles.percentageCircle}>
                  <Text
                    style={[
                      styles.percentageText,
                      {
                        color:
                          stats.percentage >= 90
                            ? colors.success
                            : stats.percentage >= 75
                            ? colors.warning
                            : colors.error,
                      },
                    ]}
                  >
                    {stats.percentage.toFixed(1)}%
                  </Text>
                  <Text style={[styles.percentageLabel, { color: colors.grey[600] }]}>
                    Attendance
                  </Text>
                </View>
              </View>

              <View style={styles.detailsRow}>
                <View style={styles.detailItem}>
                  <View
                    style={[
                      styles.detailIconContainer,
                      { backgroundColor: colors.success + '20' },
                    ]}
                  >
                    <PieChart size={20} color={colors.success} />
                  </View>
                  <Text style={{ color: colors.text, fontWeight: 'bold', fontSize: 18 }}>
                    {stats.presentDays}
                  </Text>
                  <Text style={{ color: colors.grey[600], fontSize: 14 }}>
                    Present Days
                  </Text>
                </View>

                <View style={styles.detailItem}>
                  <View
                    style={[
                      styles.detailIconContainer,
                      { backgroundColor: colors.error + '20' },
                    ]}
                  >
                    <PieChart size={20} color={colors.error} />
                  </View>
                  <Text style={{ color: colors.text, fontWeight: 'bold', fontSize: 18 }}>
                    {stats.absentDays}
                  </Text>
                  <Text style={{ color: colors.grey[600], fontSize: 14 }}>
                    Absent Days
                  </Text>
                </View>

                <View style={styles.detailItem}>
                  <View
                    style={[
                      styles.detailIconContainer,
                      { backgroundColor: colors.primary + '20' },
                    ]}
                  >
                    <Calendar size={20} color={colors.primary} />
                  </View>
                  <Text style={{ color: colors.text, fontWeight: 'bold', fontSize: 18 }}>
                    {stats.totalDays}
                  </Text>
                  <Text style={{ color: colors.grey[600], fontSize: 14 }}>
                    Total Days
                  </Text>
                </View>
              </View>
            </Card>
          </Animated.View>

          <Animated.View entering={FadeInRight.delay(300).duration(500)}>
            <Card style={styles.chartCard}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                Attendance Trend
              </Text>
              
              {chartData && chartData.datasets[0].data.some(value => value > 0) ? (
                <View style={styles.chartContainer}>
                  <LineChart
                    data={chartData}
                    width={Layout.window.width - 64}
                    height={220}
                    chartConfig={chartConfig}
                    bezier
                    style={styles.chart}
                  />
                </View>
              ) : (
                <View style={styles.noDataContainer}>
                  <BarChart3 size={48} color={colors.grey[300]} />
                  <Text style={{ color: colors.grey[500], marginTop: 12 }}>
                    No attendance data available for this period
                  </Text>
                </View>
              )}
            </Card>
          </Animated.View>

          <Animated.View entering={FadeInRight.delay(500).duration(500)}>
            <Card style={styles.statusCard}>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                Attendance Status
              </Text>
              
              <View
                style={[
                  styles.statusContainer,
                  {
                    backgroundColor:
                      stats.percentage >= 90
                        ? colors.success + '20'
                        : stats.percentage >= 75
                        ? colors.warning + '20'
                        : colors.error + '20',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    {
                      color:
                        stats.percentage >= 90
                          ? colors.success
                          : stats.percentage >= 75
                          ? colors.warning
                          : colors.error,
                    },
                  ]}
                >
                  {stats.percentage >= 90
                    ? 'Excellent Attendance'
                    : stats.percentage >= 75
                    ? 'Regular Attendance'
                    : 'Attendance Warning'}
                </Text>
                <Text style={[styles.statusDescription, { color: colors.grey[700] }]}>
                  {stats.percentage >= 90
                    ? 'Keep up the good work! Your attendance is excellent.'
                    : stats.percentage >= 75
                    ? 'Your attendance is good. Try to maintain this consistency.'
                    : 'Your attendance is below 75%. This could affect your academic performance.'}
                </Text>
              </View>
            </Card>
          </Animated.View>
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
    marginBottom: 24,
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 16,
    marginTop: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
  },
  statsCard: {
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  periodSelector: {
    flexDirection: 'row',
    marginBottom: 16,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  periodOption: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodText: {
    fontWeight: '500',
  },
  monthSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  monthYear: {
    fontSize: 16,
    fontWeight: '600',
  },
  percentageContainer: {
    alignItems: 'center',
    marginVertical: 16,
  },
  percentageCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 8,
    borderColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  percentageText: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  percentageLabel: {
    fontSize: 14,
    marginTop: 4,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  detailItem: {
    alignItems: 'center',
  },
  detailIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  chartCard: {
    marginBottom: 16,
  },
  chartContainer: {
    alignItems: 'center',
  },
  chart: {
    borderRadius: 16,
  },
  noDataContainer: {
    height: 220,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusCard: {
    marginBottom: 20,
  },
  statusContainer: {
    padding: 16,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  statusDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
});