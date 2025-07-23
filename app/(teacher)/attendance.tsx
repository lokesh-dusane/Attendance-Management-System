import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  useColorScheme,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '@/context/AuthContext';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Colors from '@/constants/Colors';
import { Calendar, CheckCircle, XCircle } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Student, Attendance } from '@/types';
import Animated, { FadeIn } from 'react-native-reanimated';

export default function TeacherAttendanceScreen() {
  const { user } = useAuth();
  const colorScheme = useColorScheme() || 'light';
  const colors = Colors[colorScheme];

  const [students, setStudents] = useState<Student[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [attendance, setAttendance] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [classes, setClasses] = useState<string[]>([]);
  const [savedAttendance, setSavedAttendance] = useState<Attendance[]>([]);

  // Load students and classes
  useEffect(() => {
    const loadStudents = async () => {
      try {
        const storedStudents = await AsyncStorage.getItem('@students');
        if (storedStudents) {
          const parsedStudents = JSON.parse(storedStudents);
          setStudents(parsedStudents);
          
          // Extract unique classes
          const uniqueClasses = Array.from(new Set(parsedStudents.map((s: Student) => s.classSection)));
          setClasses(uniqueClasses);
          
          // Set default selected class if available
          if (uniqueClasses.length > 0 && !selectedClass) {
            setSelectedClass(uniqueClasses[0]);
          }
        }
      } catch (error) {
        console.error('Failed to load students:', error);
      }
    };
    
    const loadSavedAttendance = async () => {
      try {
        const storedAttendance = await AsyncStorage.getItem('@attendance');
        if (storedAttendance) {
          setSavedAttendance(JSON.parse(storedAttendance));
        }
      } catch (error) {
        console.error('Failed to load attendance records:', error);
      }
    };
    
    loadStudents();
    loadSavedAttendance();
  }, []);

  // Load existing attendance for the selected class and date
  useEffect(() => {
    if (selectedClass && selectedDate && savedAttendance.length > 0) {
      const existingAttendance: Record<string, boolean> = {};
      
      // Filter attendance records for the selected class and date
      const filteredAttendance = savedAttendance.filter(record => 
        record.classSection === selectedClass && record.date === selectedDate
      );
      
      // Initialize attendance status for each student
      filteredAttendance.forEach(record => {
        existingAttendance[record.studentId] = record.status === 'present';
      });
      
      setAttendance(existingAttendance);
    } else {
      // Reset attendance when class or date changes
      setAttendance({});
    }
  }, [selectedClass, selectedDate, savedAttendance]);

  // Filter students by selected class
  const filteredStudents = students.filter(
    student => student.classSection === selectedClass
  );

  // Toggle attendance status
  const toggleAttendance = (studentId: string) => {
    setAttendance(prev => ({
      ...prev,
      [studentId]: !(prev[studentId] ?? false),
    }));
  };

  // Submit attendance
  const submitAttendance = async () => {
    try {
      setIsLoading(true);
      
      // Only proceed if students are present and class is selected
      if (filteredStudents.length === 0 || !selectedClass) {
        alert('No students found for this class');
        setIsLoading(false);
        return;
      }
      
      // Create attendance records
      const attendanceRecords: Attendance[] = filteredStudents.map(student => {
        // Check if the student has an attendance status, default to absent
        const isPresent = attendance[student._id] ?? false;
        
        // Create or update attendance record
        return {
          _id: `${student._id}-${selectedDate}`,
          studentId: student._id,
          classSection: selectedClass,
          date: selectedDate,
          status: isPresent ? 'present' : 'absent',
          markedBy: user?._id || 'unknown',
          createdAt: new Date(),
          updatedAt: new Date(),
        };
      });
      
      // Filter out existing records for the same class and date
      const otherAttendanceRecords = savedAttendance.filter(
        record => !(record.classSection === selectedClass && record.date === selectedDate)
      );
      
      // Combine with new records
      const updatedAttendance = [...otherAttendanceRecords, ...attendanceRecords];
      
      // Save to storage
      await AsyncStorage.setItem('@attendance', JSON.stringify(updatedAttendance));
      setSavedAttendance(updatedAttendance);
      
      alert('Attendance submitted successfully!');
    } catch (error) {
      console.error('Failed to save attendance:', error);
      alert('Failed to submit attendance');
    } finally {
      setIsLoading(false);
    }
  };

  // Generate date picker options for the last week
  const dateOptions = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - i);
    return date.toISOString().split('T')[0];
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Mark Attendance</Text>
      </View>
      
      <View style={styles.selectionContainer}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Class</Text>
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
          {classes.length === 0 && (
            <Text style={{ color: colors.grey[500], padding: 10 }}>
              No classes available. Add students first.
            </Text>
          )}
        </ScrollView>
        
        <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 16 }]}>Date</Text>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          style={styles.dateSelector}
        >
          {dateOptions.map(date => {
            const dateObj = new Date(date);
            const displayDate = dateObj.toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
            });
            const isToday = new Date().toISOString().split('T')[0] === date;
            
            return (
              <TouchableOpacity
                key={date}
                style={[
                  styles.dateOption,
                  {
                    backgroundColor:
                      selectedDate === date ? colors.primary : colors.grey[100],
                  },
                ]}
                onPress={() => setSelectedDate(date)}
              >
                <Calendar
                  size={18}
                  color={selectedDate === date ? '#FFFFFF' : colors.text}
                />
                <Text
                  style={{
                    color: selectedDate === date ? '#FFFFFF' : colors.text,
                    fontWeight: '500',
                    marginLeft: 4,
                  }}
                >
                  {displayDate} {isToday ? '(Today)' : ''}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
      
      <View style={styles.attendanceContainer}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Students</Text>
        
        {filteredStudents.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={{ color: colors.grey[500], textAlign: 'center' }}>
              {selectedClass
                ? 'No students found in this class'
                : 'Please select a class to mark attendance'}
            </Text>
          </View>
        ) : (
          <ScrollView style={styles.studentList}>
            {filteredStudents.map((student, index) => (
              <Animated.View 
                key={student._id}
                entering={FadeIn.delay(index * 100).duration(300)}
              >
                <Card style={styles.studentCard}>
                  <TouchableOpacity
                    style={styles.studentRow}
                    onPress={() => toggleAttendance(student._id)}
                  >
                    <View>
                      <Text style={[styles.studentName, { color: colors.text }]}>
                        {student.fullName}
                      </Text>
                      <Text style={[styles.studentDetails, { color: colors.grey[600] }]}>
                        Roll: {student.rollNumber}
                      </Text>
                    </View>
                    <View style={styles.attendanceStatus}>
                      {attendance[student._id] ? (
                        <CheckCircle size={24} color={colors.success} />
                      ) : (
                        <XCircle size={24} color={colors.error} />
                      )}
                      <Text
                        style={[
                          styles.statusText,
                          {
                            color: attendance[student._id] ? colors.success : colors.error,
                          },
                        ]}
                      >
                        {attendance[student._id] ? 'Present' : 'Absent'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                </Card>
              </Animated.View>
            ))}
          </ScrollView>
        )}
      </View>
      
      {filteredStudents.length > 0 && (
        <View style={styles.submitContainer}>
          <Button
            title="Submit Attendance"
            onPress={submitAttendance}
            loading={isLoading}
            disabled={isLoading || filteredStudents.length === 0}
          />
        </View>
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
  selectionContainer: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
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
  dateSelector: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  dateOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginRight: 10,
  },
  attendanceContainer: {
    flex: 1,
  },
  studentList: {
    flex: 1,
  },
  studentCard: {
    marginBottom: 12,
    padding: 0,
    overflow: 'hidden',
  },
  studentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  studentName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  studentDetails: {
    fontSize: 14,
  },
  attendanceStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    marginLeft: 8,
    fontWeight: '500',
  },
  submitContainer: {
    marginTop: 20,
    marginBottom: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
});