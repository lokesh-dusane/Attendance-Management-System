import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  useColorScheme,
  TouchableOpacity,
  TextInput,
  Alert,
  Platform,
} from 'react-native';
import { useAuth } from '@/context/AuthContext';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Colors from '@/constants/Colors';
import { Calendar, Upload, Clock, CheckCircle, XCircle, File } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Student, LeaveRequest } from '@/types';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import Animated, { FadeIn, FadeInRight, FadeInUp } from 'react-native-reanimated';

export default function LeaveRequestScreen() {
  const { user } = useAuth();
  const colorScheme = useColorScheme() || 'light';
  const colors = Colors[colorScheme];

  const [student, setStudent] = useState<Student | null>(null);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [showForm, setShowForm] = useState(false);

  // Form state
  const [reason, setReason] = useState('');
  const [fromDate, setFromDate] = useState(new Date().toISOString().split('T')[0]);
  const [toDate, setToDate] = useState(new Date().toISOString().split('T')[0]);
  const [documentUrl, setDocumentUrl] = useState('');
  const [documentName, setDocumentName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load student data and leave requests
  useEffect(() => {
    const loadData = async () => {
      if (!user) return;

      try {
        // Load students to find current student
        const storedStudents = await AsyncStorage.getItem('@students');
        if (storedStudents) {
          const students = JSON.parse(storedStudents);
          const currentStudent = students.find(
            (s: Student) => s.email === user.email
          );
          
          if (currentStudent) {
            setStudent(currentStudent);
          }
        }

        // Load leave requests
        const storedLeaveRequests = await AsyncStorage.getItem('@leaveRequests');
        if (storedLeaveRequests) {
          const allRequests = JSON.parse(storedLeaveRequests);
          setLeaveRequests(allRequests);
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      }
    };

    loadData();
  }, [user]);

  // Get student's leave requests
  const getStudentLeaveRequests = () => {
    if (!student) return [];
    return leaveRequests.filter(
      request => request.studentId === student._id
    ).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  };

  // Pick document
  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const document = result.assets[0];
        // In a real app, you would upload the file to a server here
        // For this demo, we'll just store the file name
        setDocumentUrl(document.uri);
        setDocumentName(document.name);
      }
    } catch (err) {
      console.error('Document picker error:', err);
    }
  };

  // Submit leave request
  const submitLeaveRequest = async () => {
    if (!student) return;
    
    if (!reason) {
      Alert.alert('Error', 'Please provide a reason for your leave request');
      return;
    }

    const fromDateObj = new Date(fromDate);
    const toDateObj = new Date(toDate);
    
    if (fromDateObj > toDateObj) {
      Alert.alert('Error', 'From date cannot be later than to date');
      return;
    }

    setIsSubmitting(true);

    try {
      // Create new leave request
      const newRequest: LeaveRequest = {
        _id: Date.now().toString(),
        studentId: student._id,
        reason,
        fromDate,
        toDate,
        documentUrl: documentUrl || undefined,
        status: 'pending',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Add to existing requests
      const updatedRequests = [...leaveRequests, newRequest];
      await AsyncStorage.setItem('@leaveRequests', JSON.stringify(updatedRequests));
      setLeaveRequests(updatedRequests);

      // Reset form
      setReason('');
      setFromDate(new Date().toISOString().split('T')[0]);
      setToDate(new Date().toISOString().split('T')[0]);
      setDocumentUrl('');
      setDocumentName('');
      setShowForm(false);

      Alert.alert('Success', 'Leave request submitted successfully');
    } catch (error) {
      console.error('Failed to save leave request:', error);
      Alert.alert('Error', 'Failed to submit leave request');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Format date for display
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  // Get status color based on request status
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return colors.success;
      case 'rejected':
        return colors.error;
      case 'pending':
      default:
        return colors.warning;
    }
  };

  const studentRequests = getStudentLeaveRequests();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Leave Requests</Text>
        <Button
          title={showForm ? 'Cancel' : 'Apply for Leave'}
          onPress={() => setShowForm(!showForm)}
          variant={showForm ? 'outline' : 'primary'}
          size="small"
          style={{ minWidth: 120 }}
        />
      </View>

      {showForm ? (
        <Animated.View entering={FadeIn.duration(300)} style={styles.formContainer}>
          <Card style={{ padding: 20 }}>
            <Text style={[styles.formTitle, { color: colors.text }]}>
              New Leave Application
            </Text>
            
            <View style={styles.dateContainer}>
              <View style={styles.dateField}>
                <Text style={[styles.inputLabel, { color: colors.text }]}>From Date</Text>
                {Platform.OS === 'web' ? (
                  <TextInput
                    style={[
                      styles.input,
                      {
                        borderColor: colors.border,
                        backgroundColor: colors.grey[100],
                        color: colors.text,
                      },
                    ]}
                    value={fromDate}
                    onChangeText={setFromDate}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={colors.grey[400]}
                  />
                ) : (
                  <TextInput
                    style={[
                      styles.input,
                      {
                        borderColor: colors.border,
                        backgroundColor: colors.grey[100],
                        color: colors.text,
                      },
                    ]}
                    value={fromDate}
                    onChangeText={setFromDate}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={colors.grey[400]}
                  />
                )}
              </View>
              <View style={styles.dateField}>
                <Text style={[styles.inputLabel, { color: colors.text }]}>To Date</Text>
                {Platform.OS === 'web' ? (
                  <TextInput
                    style={[
                      styles.input,
                      {
                        borderColor: colors.border,
                        backgroundColor: colors.grey[100],
                        color: colors.text,
                      },
                    ]}
                    value={toDate}
                    onChangeText={setToDate}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={colors.grey[400]}
                  />
                ) : (
                  <TextInput
                    style={[
                      styles.input,
                      {
                        borderColor: colors.border,
                        backgroundColor: colors.grey[100],
                        color: colors.text,
                      },
                    ]}
                    value={toDate}
                    onChangeText={setToDate}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={colors.grey[400]}
                  />
                )}
              </View>
            </View>
            
            <View style={styles.inputRow}>
              <Text style={[styles.inputLabel, { color: colors.text }]}>Reason for Leave</Text>
              <TextInput
                style={[
                  styles.textArea,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.grey[100],
                    color: colors.text,
                  },
                ]}
                value={reason}
                onChangeText={setReason}
                placeholder="Enter reason for leave"
                placeholderTextColor={colors.grey[400]}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>
            
            <View style={styles.inputRow}>
              <Text style={[styles.inputLabel, { color: colors.text }]}>
                Supporting Document (Optional)
              </Text>
              {documentName ? (
                <View
                  style={[
                    styles.documentPreview,
                    { borderColor: colors.border, backgroundColor: colors.grey[100] },
                  ]}
                >
                  <File size={24} color={colors.primary} />
                  <Text
                    style={[styles.documentName, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {documentName}
                  </Text>
                  <TouchableOpacity onPress={() => {
                    setDocumentUrl('');
                    setDocumentName('');
                  }}>
                    <Text style={{ color: colors.error }}>Remove</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={[
                    styles.uploadButton,
                    { borderColor: colors.border, backgroundColor: colors.grey[100] },
                  ]}
                  onPress={pickDocument}
                >
                  <Upload size={24} color={colors.primary} />
                  <Text style={[styles.uploadText, { color: colors.text }]}>
                    Upload Document
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            
            <Button
              title="Submit Request"
              onPress={submitLeaveRequest}
              loading={isSubmitting}
              style={{ marginTop: 20 }}
            />
          </Card>
        </Animated.View>
      ) : (
        <ScrollView style={styles.requestsContainer} showsVerticalScrollIndicator={false}>
          {studentRequests.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={{ color: colors.grey[500], textAlign: 'center' }}>
                No leave requests found
              </Text>
              <Text style={{ color: colors.grey[500], textAlign: 'center', marginTop: 8 }}>
                Apply for a leave by clicking the button above
              </Text>
            </View>
          ) : (
            studentRequests.map((request, index) => (
              <Animated.View
                key={request._id}
                entering={FadeInRight.delay(index * 100).duration(300)}
              >
                <Card style={styles.requestCard}>
                  <View style={styles.requestHeader}>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: getStatusColor(request.status) + '20' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          { color: getStatusColor(request.status) },
                        ]}
                      >
                        {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                      </Text>
                    </View>
                    <Text style={[styles.dateSubmitted, { color: colors.grey[500] }]}>
                      Submitted {new Date(request.createdAt).toLocaleDateString()}
                    </Text>
                  </View>
                  
                  <View style={styles.dateRangeContainer}>
                    <Calendar size={18} color={colors.grey[600]} />
                    <Text style={[styles.dateRangeText, { color: colors.text }]}>
                      {formatDate(request.fromDate)} - {formatDate(request.toDate)}
                    </Text>
                    <Text style={[styles.daysCount, { color: colors.grey[600] }]}>
                      ({Math.ceil((new Date(request.toDate).getTime() - new Date(request.fromDate).getTime()) / (1000 * 60 * 60 * 24)) + 1} days)
                    </Text>
                  </View>
                  
                  <View style={styles.reasonContainer}>
                    <Text style={[styles.reasonLabel, { color: colors.grey[600] }]}>
                      Reason:
                    </Text>
                    <Text style={[styles.reasonText, { color: colors.text }]}>
                      {request.reason}
                    </Text>
                  </View>
                  
                  {request.documentUrl && (
                    <TouchableOpacity
                      style={[
                        styles.documentLink,
                        { backgroundColor: colors.grey[100] },
                      ]}
                      onPress={() => {
                        // In a real app, this would open the document
                        Alert.alert('Document', 'Document would open here in a real app');
                      }}
                    >
                      <File size={16} color={colors.primary} />
                      <Text style={[styles.documentLinkText, { color: colors.primary }]}>
                        View Attached Document
                      </Text>
                    </TouchableOpacity>
                  )}
                  
                  {request.status !== 'pending' && (
                    <View
                      style={[
                        styles.responseContainer,
                        {
                          backgroundColor:
                            request.status === 'approved'
                              ? colors.success + '10'
                              : colors.error + '10',
                        },
                      ]}
                    >
                      {request.status === 'approved' ? (
                        <CheckCircle size={16} color={colors.success} />
                      ) : (
                        <XCircle size={16} color={colors.error} />
                      )}
                      <Text
                        style={[
                          styles.responseText,
                          {
                            color:
                              request.status === 'approved'
                                ? colors.success
                                : colors.error,
                          },
                        ]}
                      >
                        {request.status === 'approved' ? 'Approved' : 'Rejected'}
                        {request.remarks ? `: ${request.remarks}` : ''}
                      </Text>
                    </View>
                  )}
                  
                  {request.status === 'pending' && (
                    <View style={styles.pendingContainer}>
                      <Clock size={16} color={colors.warning} />
                      <Text style={[styles.pendingText, { color: colors.warning }]}>
                        Waiting for approval
                      </Text>
                    </View>
                  )}
                </Card>
              </Animated.View>
            ))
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 60,
    marginBottom: 20,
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
    marginBottom: 20,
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
  textArea: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
    fontSize: 16,
    height: 100,
  },
  dateContainer: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  dateField: {
    flex: 1,
    marginRight: 8,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 60,
    borderWidth: 1,
    borderRadius: 8,
    borderStyle: 'dashed',
  },
  uploadText: {
    marginLeft: 8,
    fontWeight: '500',
  },
  documentPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    borderRadius: 8,
  },
  documentName: {
    flex: 1,
    marginHorizontal: 8,
  },
  requestsContainer: {
    flex: 1,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    marginTop: 40,
  },
  requestCard: {
    marginBottom: 16,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  dateSubmitted: {
    fontSize: 12,
  },
  dateRangeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  dateRangeText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '500',
  },
  daysCount: {
    marginLeft: 8,
    fontSize: 14,
  },
  reasonContainer: {
    marginBottom: 12,
  },
  reasonLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  reasonText: {
    fontSize: 14,
    lineHeight: 20,
  },
  documentLink: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  documentLinkText: {
    marginLeft: 8,
    fontWeight: '500',
  },
  pendingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  pendingText: {
    marginLeft: 8,
    fontWeight: '500',
  },
  responseContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  responseText: {
    marginLeft: 8,
    fontWeight: '500',
  },
});