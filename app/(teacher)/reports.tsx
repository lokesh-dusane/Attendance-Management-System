import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  useColorScheme,
  TextInput,
} from 'react-native';
import { useAuth } from '@/context/AuthContext';
import Card from '@/components/ui/Card';
import Colors from '@/constants/Colors';
import Layout from '@/constants/Layout';
import { Calendar, Users, User, Search, Filter } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Student, Attendance } from '@/types';
import { LineChart } from 'react-native-chart-kit';

enum ReportView {
  ByStudent,
  ByClass
}

export default function TeacherReportsScreen() {
  const { user } = useAuth();
  const colorScheme = useColorScheme() || 'light';
  const colors = Colors[colorScheme];
  
  const [students, setStudents] = useState<Student[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<Attendance[]>([]);
  const [classes, setClasses] = useState<string[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [selectedStudent, setSelectedStudent] = useState<string>('');
  const [reportView, setReportView] = useState<ReportView>(ReportView.ByClass);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Load data from storage
  useEffect(() => {
    const loadData = async () => {
      try {
        // Load students
        const storedStudents = await AsyncStorage.getItem('@students');
        if (storedStudents) {
          const parsedStudents = JSON.parse(storedStudents);
          setStudents(parsedStudents);
          
          // Extract unique classes
          const uniqueClasses = Array.from(
            new Set(parsedStudents.map((s: Student) => s.classSection))
          );
          setClasses(uniqueClasses);
          
          // Set default selected class if available
          if (uniqueClasses.length > 0 && !selectedClass) {
            setSelectedClass(uniqueClasses[0]);
          }
        }
        
        // Load attendance records
        const storedAttendance = await AsyncStorage.getItem('@attendance');
        if (storedAttendance) {
          setAttendanceRecords(JSON.parse(storedAttendance));
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      }
    };
    
    loadData();
  }, []);
  
  // Filter students by class and search query
  const filteredStudents = students.filter(student => {
    const inSelectedClass = !selectedClass || student.classSection === selectedClass;
    const matchesSearch = !searchQuery || 
      student.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.rollNumber.toLowerCase().includes(searchQuery.toLowerCase());
    
    return inSelectedClass && matchesSearch;
  });

  // Calculate attendance statistics by class
  const getClassAttendanceStats = () => {
    if (!selectedClass || attendanceRecords.length === 0) return null;
    
    // Get all records for the selected class
    const classRecords = attendanceRecords.filter(
      record => record.classSection === selectedClass
    );
    
    // Group by date
    const recordsByDate = classRecords.reduce((acc, record) => {
      if (!acc[record.date]) {
        acc[record.date] = [];
      }
      acc[record.date].push(record);
      return acc;
    }, {} as Record<string, Attendance[]>);
    
    // Calculate attendance percentage for each date
    const dates = Object.keys(recordsByDate).sort();
    const percentages = dates.map(date => {
      const records = recordsByDate[date];
      const present = records.filter(r => r.status === 'present').length;
      return (present / records.length) * 100;
    });
    
    // Format dates for display
    const displayDates = dates.map(date => {
      const d = new Date(date);
      return `${d.getDate()}/${d.getMonth() + 1}`;
    });
    
    return {
      labels: displayDates.slice(-7), // Last 7 days
      datasets: [
        {
          data: percentages.slice(-7), // Last 7 days
          color: () => colors.primary,
        },
      ],
    };
  };
  
  // Calculate student attendance statistics
  const getStudentAttendanceStats = (studentId: string) => {
    if (!studentId || attendanceRecords.length === 0) return null;
    
    // Get all records for the selected student
    const studentRecords = attendanceRecords.filter(
      record => record.studentId === studentId
    );
    
    // Calculate overall attendance percentage
    const totalClasses = studentRecords.length;
    const presentCount = studentRecords.filter(r => r.status === 'present').length;
    const percentage = totalClasses > 0 ? (presentCount / totalClasses) * 100 : 0;
    
    // Group by date
    const recordsByDate = studentRecords.reduce((acc, record) => {
      if (!acc[record.date]) {
        acc[record.date] = record;
      }
      return acc;
    }, {} as Record<string, Attendance>);
    
    // Sort dates
    const sortedDates = Object.keys(recordsByDate).sort();
    
    return {
      percentage,
      presentCount,
      totalClasses,
      recentAttendance: sortedDates.slice(-10).map(date => ({
        date,
        status: recordsByDate[date].status,
      })),
    };
  };

  // Chart config
  const chartConfig = {
    backgroundGradientFrom: colors.background,
    backgroundGradientTo: colors.background,
    decimalPlaces: 0,
    color: () => colors.primary,
    labelColor: () => colors.text,
    propsForDots: {
      r: "6",
      strokeWidth: "2",
      stroke: colors.primary
    },
    propsForLabels: {
      fontSize: 12,
    },
  };

  // Calculate class attendance data for chart
  const classAttendanceData = getClassAttendanceStats();

  // Get selected student details
  const selectedStudentDetails = students.find(s => s._id === selectedStudent);
  const studentAttendanceStats = selectedStudent ? getStudentAttendanceStats(selectedStudent) : null;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Attendance Reports</Text>
      </View>
      
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[
            styles.tabButton,
            reportView === ReportView.ByClass && {
              borderBottomColor: colors.primary,
              borderBottomWidth: 2,
            },
          ]}
          onPress={() => setReportView(ReportView.ByClass)}
        >
          <Users 
            size={20} 
            color={reportView === ReportView.ByClass ? colors.primary : colors.grey[500]} 
          />
          <Text
            style={[
              styles.tabText,
              {
                color: reportView === ReportView.ByClass ? colors.primary : colors.grey[500],
              },
            ]}
          >
            By Class
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[
            styles.tabButton,
            reportView === ReportView.ByStudent && {
              borderBottomColor: colors.primary,
              borderBottomWidth: 2,
            },
          ]}
          onPress={() => setReportView(ReportView.ByStudent)}
        >
          <User 
            size={20} 
            color={reportView === ReportView.ByStudent ? colors.primary : colors.grey[500]} 
          />
          <Text
            style={[
              styles.tabText,
              {
                color: reportView === ReportView.ByStudent ? colors.primary : colors.grey[500],
              },
            ]}
          >
            By Student
          </Text>
        </TouchableOpacity>
      </View>
      
      {/* Filter Options */}
      <View style={styles.filterContainer}>
        <Text style={[styles.filterLabel, { color: colors.text }]}>
          {reportView === ReportView.ByClass ? 'Select Class:' : 'Filter:'}
        </Text>
        
        {reportView === ReportView.ByClass && (
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false} 
            style={styles.classSelector}
          >
            {classes.map(className => (
              <TouchableOpacity
                key={className}
                style={[
                  styles.classOption,
                  {
                    backgroundColor:
                      selectedClass === className ? colors.primary : colors.grey[100],
                  },
                ]}
                onPress={() => setSelectedClass(className)}
              >
                <Text
                  style={{
                    color: selectedClass === className ? '#FFFFFF' : colors.text,
                    fontWeight: '500',
                  }}
                >
                  {className}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}
        
        {reportView === ReportView.ByStudent && (
          <View style={styles.searchContainer}>
            <View style={[styles.searchBar, { backgroundColor: colors.grey[100], borderColor: colors.border }]}>
              <Search size={20} color={colors.grey[500]} />
              <TextInput
                style={[styles.searchInput, { color: colors.text }]}
                placeholder="Search students..."
                placeholderTextColor={colors.grey[400]}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>
          </View>
        )}
      </View>
      
      {/* Report Content */}
      <ScrollView style={styles.reportsContainer}>
        {reportView === ReportView.ByClass && selectedClass && (
          <View>
            <Card>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {selectedClass} - Attendance Overview
              </Text>
              
              {classAttendanceData ? (
                <View style={styles.chartContainer}>
                  <Text style={[styles.chartTitle, { color: colors.grey[600] }]}>
                    Last 7 Days Attendance Trend (%)
                  </Text>
                  <LineChart
                    data={classAttendanceData}
                    width={Layout.window.width - 64}
                    height={220}
                    chartConfig={chartConfig}
                    bezier
                    style={styles.chart}
                  />
                </View>
              ) : (
                <Text style={{ color: colors.grey[500], textAlign: 'center', padding: 20 }}>
                  No attendance data available for this class
                </Text>
              )}
            </Card>
            
            <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 20 }]}>
              Student Attendance Details
            </Text>
            
            {filteredStudents
              .filter(student => student.classSection === selectedClass)
              .map(student => {
                const stats = getStudentAttendanceStats(student._id);
                const attendancePercentage = stats?.percentage.toFixed(0) || '0';
                
                return (
                  <Card key={student._id} style={styles.studentCard}>
                    <View style={styles.studentAttendanceRow}>
                      <View>
                        <Text style={[styles.studentName, { color: colors.text }]}>
                          {student.fullName}
                        </Text>
                        <Text style={[styles.studentRoll, { color: colors.grey[600] }]}>
                          Roll: {student.rollNumber}
                        </Text>
                      </View>
                      <View style={styles.percentageContainer}>
                        <Text style={[styles.attendancePercent, { 
                          color: parseFloat(attendancePercentage) < 75 ? colors.error : colors.success 
                        }]}>
                          {attendancePercentage}%
                        </Text>
                        <Text style={[styles.attendanceLabel, { color: colors.grey[500] }]}>
                          Present: {stats?.presentCount || 0}/{stats?.totalClasses || 0}
                        </Text>
                      </View>
                    </View>
                  </Card>
                );
              })}
          </View>
        )}
        
        {reportView === ReportView.ByStudent && (
          <View>
            {!selectedStudent ? (
              // Student selection list
              <>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  Select a student to view detailed report
                </Text>
                {filteredStudents.length === 0 ? (
                  <Text style={{ color: colors.grey[500], textAlign: 'center', padding: 20 }}>
                    No students match your search criteria
                  </Text>
                ) : (
                  filteredStudents.map(student => (
                    <TouchableOpacity 
                      key={student._id} 
                      onPress={() => setSelectedStudent(student._id)}
                    >
                      <Card style={styles.studentSelectCard}>
                        <View style={styles.studentSelectRow}>
                          <View>
                            <Text style={[styles.studentName, { color: colors.text }]}>
                              {student.fullName}
                            </Text>
                            <Text style={[styles.studentDetails, { color: colors.grey[600] }]}>
                              Roll: {student.rollNumber} | Class: {student.classSection}
                            </Text>
                          </View>
                        </View>
                      </Card>
                    </TouchableOpacity>
                  ))
                )}
              </>
            ) : (
              // Detailed student report
              <>
                <TouchableOpacity 
                  style={styles.backButton}
                  onPress={() => setSelectedStudent('')}
                >
                  <Text style={{ color: colors.primary }}>← Back to students</Text>
                </TouchableOpacity>
                
                <Card>
                  <Text style={[styles.cardTitle, { color: colors.text }]}>
                    {selectedStudentDetails?.fullName} - Attendance Report
                  </Text>
                  
                  <View style={styles.statsContainer}>
                    <View style={styles.statItem}>
                      <Text style={[styles.statValue, { 
                        color: studentAttendanceStats && studentAttendanceStats.percentage < 75 
                          ? colors.error 
                          : colors.success 
                      }]}>
                        {studentAttendanceStats?.percentage.toFixed(0) || '0'}%
                      </Text>
                      <Text style={[styles.statLabel, { color: colors.grey[600] }]}>
                        Attendance
                      </Text>
                    </View>
                    
                    <View style={styles.statItem}>
                      <Text style={[styles.statValue, { color: colors.text }]}>
                        {studentAttendanceStats?.presentCount || 0}
                      </Text>
                      <Text style={[styles.statLabel, { color: colors.grey[600] }]}>
                        Days Present
                      </Text>
                    </View>
                    
                    <View style={styles.statItem}>
                      <Text style={[styles.statValue, { color: colors.text }]}>
                        {studentAttendanceStats ? 
                          studentAttendanceStats.totalClasses - studentAttendanceStats.presentCount : 
                          0}
                      </Text>
                      <Text style={[styles.statLabel, { color: colors.grey[600] }]}>
                        Days Absent
                      </Text>
                    </View>
                  </View>
                </Card>
                
                <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 20 }]}>
                  Recent Attendance History
                </Text>
                
                {studentAttendanceStats?.recentAttendance?.length ? (
                  studentAttendanceStats.recentAttendance.map(item => {
                    const dateObj = new Date(item.date);
                    const formattedDate = dateObj.toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    });
                    
                    return (
                      <Card key={item.date} style={styles.attendanceHistoryCard}>
                        <View style={styles.attendanceHistoryRow}>
                          <View style={styles.attendanceDate}>
                            <Calendar size={16} color={colors.grey[500]} />
                            <Text style={[styles.dateText, { color: colors.text }]}>
                              {formattedDate}
                            </Text>
                          </View>
                          <View style={[
                            styles.attendanceStatusBadge,
                            { 
                              backgroundColor: item.status === 'present' 
                                ? colors.success + '20' 
                                : colors.error + '20' 
                            }
                          ]}>
                            <Text style={[
                              styles.statusText, 
                              { 
                                color: item.status === 'present' 
                                  ? colors.success 
                                  : colors.error 
                              }
                            ]}>
                              {item.status === 'present' ? 'Present' : 'Absent'}
                            </Text>
                          </View>
                        </View>
                      </Card>
                    );
                  })
                ) : (
                  <Text style={{ color: colors.grey[500], textAlign: 'center', padding: 20 }}>
                    No attendance records found
                  </Text>
                )}
              </>
            )}
          </View>
        )}
      </ScrollView>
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
  tabContainer: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabText: {
    marginLeft: 8,
    fontWeight: '600',
    fontSize: 16,
  },
  filterContainer: {
    marginBottom: 16,
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 8,
  },
  classSelector: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  classOption: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 10,
  },
  searchContainer: {
    marginBottom: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
  },
  reportsContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  chartContainer: {
    alignItems: 'center',
    marginTop: 8,
  },
  chartTitle: {
    fontSize: 14,
    marginBottom: 8,
    textAlign: 'center',
  },
  chart: {
    borderRadius: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  studentCard: {
    marginBottom: 12,
  },
  studentAttendanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  studentName: {
    fontSize: 16,
    fontWeight: '600',
  },
  studentRoll: {
    fontSize: 14,
    marginTop: 4,
  },
  percentageContainer: {
    alignItems: 'flex-end',
  },
  attendancePercent: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  attendanceLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  studentSelectCard: {
    marginBottom: 12,
  },
  studentSelectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  studentDetails: {
    fontSize: 14,
    marginTop: 4,
  },
  backButton: {
    marginBottom: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    marginBottom: 16,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 14,
    marginTop: 4,
  },
  attendanceHistoryCard: {
    marginBottom: 12,
    paddingVertical: 12,
  },
  attendanceHistoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  attendanceDate: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateText: {
    marginLeft: 8,
    fontSize: 16,
  },
  attendanceStatusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    fontWeight: '600',
    fontSize: 14,
  },
});