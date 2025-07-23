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
import Button from '@/components/ui/Button';
import Colors from '@/constants/Colors';
import { Plus, Search, Edit2, Trash2 } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Student } from '@/types';
import Animated, { FadeIn, FadeInRight } from 'react-native-reanimated';

export default function TeacherStudentsScreen() {
  const { user } = useAuth();
  const colorScheme = useColorScheme() || 'light';
  const colors = Colors[colorScheme];
  
  const [students, setStudents] = useState<Student[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  
  // Form state
  const [fullName, setFullName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [classSection, setClassSection] = useState('');
  const [email, setEmail] = useState('');
  
  // Fetch students from storage
  useEffect(() => {
    const loadStudents = async () => {
      try {
        const storedStudents = await AsyncStorage.getItem('@students');
        if (storedStudents) {
          setStudents(JSON.parse(storedStudents));
        }
      } catch (error) {
        console.error('Failed to load students:', error);
      }
    };
    
    loadStudents();
  }, []);
  
  // Save students to storage
  const saveStudents = async (updatedStudents: Student[]) => {
    try {
      await AsyncStorage.setItem('@students', JSON.stringify(updatedStudents));
      setStudents(updatedStudents);
    } catch (error) {
      console.error('Failed to save students:', error);
    }
  };
  
  // Add or update student
  const handleSaveStudent = () => {
    if (!fullName || !rollNumber || !classSection || !email) {
      alert('All fields are required');
      return;
    }
    
    if (editingStudent) {
      // Update existing student
      const updatedStudents = students.map(student => 
        student._id === editingStudent._id 
          ? { ...student, fullName, rollNumber, classSection, email, updatedAt: new Date() }
          : student
      );
      saveStudents(updatedStudents);
    } else {
      // Add new student
      const newStudent: Student = {
        _id: Date.now().toString(),
        userId: Date.now().toString(),
        fullName,
        rollNumber,
        classSection,
        email,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      saveStudents([...students, newStudent]);
    }
    
    // Reset form
    setFullName('');
    setRollNumber('');
    setClassSection('');
    setEmail('');
    setEditingStudent(null);
    setShowAddForm(false);
  };
  
  // Delete student
  const handleDeleteStudent = (id: string) => {
    const updatedStudents = students.filter(student => student._id !== id);
    saveStudents(updatedStudents);
  };
  
  // Edit student
  const handleEditStudent = (student: Student) => {
    setFullName(student.fullName);
    setRollNumber(student.rollNumber);
    setClassSection(student.classSection);
    setEmail(student.email);
    setEditingStudent(student);
    setShowAddForm(true);
  };
  
  // Filter students based on search query
  const filteredStudents = students.filter(student => {
    const query = searchQuery.toLowerCase();
    return (
      student.fullName.toLowerCase().includes(query) ||
      student.rollNumber.toLowerCase().includes(query) ||
      student.classSection.toLowerCase().includes(query) ||
      student.email.toLowerCase().includes(query)
    );
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Students</Text>
        <Button
          title={showAddForm ? 'Cancel' : 'Add Student'}
          onPress={() => {
            if (showAddForm) {
              setEditingStudent(null);
              setFullName('');
              setRollNumber('');
              setClassSection('');
              setEmail('');
            }
            setShowAddForm(!showAddForm);
          }}
          variant={showAddForm ? 'outline' : 'primary'}
          size="small"
          style={{ minWidth: 120 }}
        />
      </View>
      
      {showAddForm && (
        <Animated.View entering={FadeIn.duration(300)} style={styles.formContainer}>
          <Card style={{ padding: 20 }}>
            <Text style={[styles.formTitle, { color: colors.text }]}>
              {editingStudent ? 'Edit Student' : 'Add New Student'}
            </Text>
            
            <View style={styles.inputRow}>
              <Text style={[styles.inputLabel, { color: colors.text }]}>Full Name</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.grey[100],
                    color: colors.text,
                  },
                ]}
                value={fullName}
                onChangeText={setFullName}
                placeholder="Enter full name"
                placeholderTextColor={colors.grey[400]}
              />
            </View>
            
            <View style={styles.inputRow}>
              <Text style={[styles.inputLabel, { color: colors.text }]}>Roll Number</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.grey[100],
                    color: colors.text,
                  },
                ]}
                value={rollNumber}
                onChangeText={setRollNumber}
                placeholder="Enter roll number"
                placeholderTextColor={colors.grey[400]}
              />
            </View>
            
            <View style={styles.inputRow}>
              <Text style={[styles.inputLabel, { color: colors.text }]}>Class/Section</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.grey[100],
                    color: colors.text,
                  },
                ]}
                value={classSection}
                onChangeText={setClassSection}
                placeholder="Enter class/section"
                placeholderTextColor={colors.grey[400]}
              />
            </View>
            
            <View style={styles.inputRow}>
              <Text style={[styles.inputLabel, { color: colors.text }]}>Email</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.grey[100],
                    color: colors.text,
                  },
                ]}
                value={email}
                onChangeText={setEmail}
                placeholder="Enter email address"
                placeholderTextColor={colors.grey[400]}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
            
            <Button
              title="Save"
              onPress={handleSaveStudent}
              style={{ marginTop: 16 }}
            />
          </Card>
        </Animated.View>
      )}
      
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
      
      <ScrollView style={styles.studentList} showsVerticalScrollIndicator={false}>
        {filteredStudents.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: colors.grey[500] }]}>
              {searchQuery
                ? 'No students match your search'
                : 'No students registered yet. Add a student to get started.'}
            </Text>
          </View>
        ) : (
          filteredStudents.map((student, index) => (
            <Animated.View 
              key={student._id} 
              entering={FadeInRight.delay(index * 100).duration(300)}
            >
              <Card style={styles.studentCard}>
                <View style={styles.studentInfo}>
                  <View>
                    <Text style={[styles.studentName, { color: colors.text }]}>
                      {student.fullName}
                    </Text>
                    <Text style={[styles.studentDetails, { color: colors.grey[600] }]}>
                      Roll: {student.rollNumber} | Class: {student.classSection}
                    </Text>
                    <Text style={[styles.studentEmail, { color: colors.grey[500] }]}>
                      {student.email}
                    </Text>
                  </View>
                  <View style={styles.actionButtons}>
                    <TouchableOpacity
                      style={[styles.iconButton, { backgroundColor: colors.grey[200] }]}
                      onPress={() => handleEditStudent(student)}
                    >
                      <Edit2 size={16} color={colors.text} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.iconButton, { backgroundColor: colors.error + '20' }]}
                      onPress={() => handleDeleteStudent(student._id)}
                    >
                      <Trash2 size={16} color={colors.error} />
                    </TouchableOpacity>
                  </View>
                </View>
              </Card>
            </Animated.View>
          ))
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 60,
    marginBottom: 24,
    paddingHorizontal: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  formContainer: {
    marginBottom: 20,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  inputRow: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    marginBottom: 8,
    fontWeight: '500',
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
    fontSize: 16,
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
  studentList: {
    flex: 1,
  },
  studentCard: {
    marginBottom: 12,
  },
  studentInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  studentName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  studentDetails: {
    fontSize: 14,
    marginBottom: 4,
  },
  studentEmail: {
    fontSize: 12,
  },
  actionButtons: {
    flexDirection: 'row',
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 16,
  },
});