import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  useColorScheme,
  Alert,
} from 'react-native';
import { useAuth } from '@/context/AuthContext';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Colors from '@/constants/Colors';
import { Calendar, FileText, CheckCircle, XCircle, ExternalLink } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Student, LeaveRequest } from '@/types';
import Animated, { FadeInRight } from 'react-native-reanimated';
import * as WebBrowser from 'expo-web-browser';

export default function LeaveRequestsScreen() {
  const { user } = useAuth();
  const colorScheme = useColorScheme() || 'light';
  const colors = Colors[colorScheme];
  
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null);
  
  // Load leave requests and students data
  useEffect(() => {
    const loadData = async () => {
      try {
        // Load leave requests
        const storedLeaveRequests = await AsyncStorage.getItem('@leaveRequests');
        if (storedLeaveRequests) {
          setLeaveRequests(JSON.parse(storedLeaveRequests));
        }
        
        // Load students
        const storedStudents = await AsyncStorage.getItem('@students');
        if (storedStudents) {
          setStudents(JSON.parse(storedStudents));
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      }
    };
    
    loadData();
  }, []);
  
  // Save leave requests to storage
  const saveLeaveRequests = async (updatedRequests: LeaveRequest[]) => {
    try {
      await AsyncStorage.setItem('@leaveRequests', JSON.stringify(updatedRequests));
      setLeaveRequests(updatedRequests);
    } catch (error) {
      console.error('Failed to save leave requests:', error);
    }
  };
  
  // Handle leave request action (approve/reject)
  const handleLeaveAction = (requestId: string, action: 'approved' | 'rejected', remarks: string = '') => {
    const updatedRequests = leaveRequests.map(request =>
      request._id === requestId
        ? { ...request, status: action, remarks, updatedAt: new Date() }
        : request
    );
    
    saveLeaveRequests(updatedRequests);
    
    // Close request detail view
    setSelectedRequest(null);
    
    // Show confirmation
    Alert.alert(
      'Success',
      `Leave request has been ${action}`,
      [{ text: 'OK' }]
    );
  };
  
  // Open document URL
  const openDocument = async (url: string) => {
    if (!url) {
      Alert.alert('Error', 'No document available');
      return;
    }
    
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch (error) {
      Alert.alert('Error', 'Could not open document');
    }
  };
  
  // Get student name by ID
  const getStudentName = (studentId: string): string => {
    const student = students.find(s => s._id === studentId);
    return student ? student.fullName : 'Unknown Student';
  };
  
  // Get student class by ID
  const getStudentClass = (studentId: string): string => {
    const student = students.find(s => s._id === studentId);
    return student ? student.classSection : '';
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
  
  // Filter leave requests based on status
  const filteredRequests = leaveRequests.filter(request => {
    if (filterStatus === 'all') return true;
    return request.status === filterStatus;
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {selectedRequest ? (
        // Detailed view of a leave request
        <View style={styles.detailContainer}>
          <View style={styles.header}>
            <TouchableOpacity
              style={[styles.backButton, { backgroundColor: colors.grey[100] }]}
              onPress={() => setSelectedRequest(null)}
            >
              <Text style={{ color: colors.primary }}>← Back</Text>
            </TouchableOpacity>
            <Text style={[styles.title, { color: colors.text }]}>Leave Request Details</Text>
          </View>
          
          <ScrollView style={styles.detailContent}>
            <Card>
              <View style={styles.requestHeader}>
                <Text style={[styles.studentName, { color: colors.text }]}>
                  {getStudentName(selectedRequest.studentId)}
                </Text>
                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor:
                        selectedRequest.status === 'approved'
                          ? colors.success + '20'
                          : selectedRequest.status === 'rejected'
                          ? colors.error + '20'
                          : colors.warning + '20',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      {
                        color:
                          selectedRequest.status === 'approved'
                            ? colors.success
                            : selectedRequest.status === 'rejected'
                            ? colors.error
                            : colors.warning,
                      },
                    ]}
                  >
                    {selectedRequest.status.charAt(0).toUpperCase() + selectedRequest.status.slice(1)}
                  </Text>
                </View>
              </View>
              
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, { color: colors.grey[600] }]}>Class:</Text>
                <Text style={[styles.infoValue, { color: colors.text }]}>
                  {getStudentClass(selectedRequest.studentId)}
                </Text>
              </View>
              
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, { color: colors.grey[600] }]}>Period:</Text>
                <Text style={[styles.infoValue, { color: colors.text }]}>
                  {formatDate(selectedRequest.fromDate)} - {formatDate(selectedRequest.toDate)}
                </Text>
              </View>
              
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, { color: colors.grey[600] }]}>Duration:</Text>
                <Text style={[styles.infoValue, { color: colors.text }]}>
                  {Math.ceil(
                    (new Date(selectedRequest.toDate).getTime() - 
                     new Date(selectedRequest.fromDate).getTime()) / 
                    (1000 * 60 * 60 * 24)
                  )} days
                </Text>
              </View>
              
              <View style={styles.reasonContainer}>
                <Text style={[styles.reasonLabel, { color: colors.grey[600] }]}>Reason:</Text>
                <Text style={[styles.reasonText, { color: colors.text }]}>
                  {selectedRequest.reason}
                </Text>
              </View>
              
              {selectedRequest.documentUrl && (
                <TouchableOpacity
                  style={[styles.documentButton, { backgroundColor: colors.grey[100] }]}
                  onPress={() => openDocument(selectedRequest.documentUrl || '')}
                >
                  <FileText size={20} color={colors.primary} />
                  <Text style={[styles.documentText, { color: colors.primary }]}>
                    View Supporting Document
                  </Text>
                  <ExternalLink size={16} color={colors.primary} />
                </TouchableOpacity>
              )}
              
              {selectedRequest.status === 'pending' ? (
                <View style={styles.actionButtons}>
                  <Button
                    title="Approve"
                    onPress={() => handleLeaveAction(selectedRequest._id, 'approved')}
                    variant="primary"
                    style={{ flex: 1, marginRight: 8 }}
                  />
                  <Button
                    title="Reject"
                    onPress={() => handleLeaveAction(selectedRequest._id, 'rejected')}
                    variant="danger"
                    style={{ flex: 1, marginLeft: 8 }}
                  />
                </View>
              ) : (
                <View style={styles.remarksContainer}>
                  <Text style={[styles.remarksLabel, { color: colors.grey[600] }]}>Remarks:</Text>
                  <Text style={[styles.remarksText, { color: colors.text }]}>
                    {selectedRequest.remarks || 'No remarks provided'}
                  </Text>
                </View>
              )}
            </Card>
          </ScrollView>
        </View>
      ) : (
        // List view of all leave requests
        <>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>Leave Requests</Text>
          </View>
          
          <View style={styles.filterTabs}>
            <TouchableOpacity
              style={[
                styles.filterTab,
                filterStatus === 'all' && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
              ]}
              onPress={() => setFilterStatus('all')}
            >
              <Text
                style={{
                  color: filterStatus === 'all' ? colors.primary : colors.grey[500],
                  fontWeight: filterStatus === 'all' ? 'bold' : 'normal',
                }}
              >
                All
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.filterTab,
                filterStatus === 'pending' && { borderBottomColor: colors.warning, borderBottomWidth: 2 },
              ]}
              onPress={() => setFilterStatus('pending')}
            >
              <Text
                style={{
                  color: filterStatus === 'pending' ? colors.warning : colors.grey[500],
                  fontWeight: filterStatus === 'pending' ? 'bold' : 'normal',
                }}
              >
                Pending
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.filterTab,
                filterStatus === 'approved' && { borderBottomColor: colors.success, borderBottomWidth: 2 },
              ]}
              onPress={() => setFilterStatus('approved')}
            >
              <Text
                style={{
                  color: filterStatus === 'approved' ? colors.success : colors.grey[500],
                  fontWeight: filterStatus === 'approved' ? 'bold' : 'normal',
                }}
              >
                Approved
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.filterTab,
                filterStatus === 'rejected' && { borderBottomColor: colors.error, borderBottomWidth: 2 },
              ]}
              onPress={() => setFilterStatus('rejected')}
            >
              <Text
                style={{
                  color: filterStatus === 'rejected' ? colors.error : colors.grey[500],
                  fontWeight: filterStatus === 'rejected' ? 'bold' : 'normal',
                }}
              >
                Rejected
              </Text>
            </TouchableOpacity>
          </View>
          
          {filteredRequests.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={{ color: colors.grey[500], textAlign: 'center' }}>
                No leave requests found
              </Text>
            </View>
          ) : (
            <ScrollView style={styles.requestList} showsVerticalScrollIndicator={false}>
              {filteredRequests.map((request, index) => (
                <Animated.View 
                  key={request._id}
                  entering={FadeInRight.delay(index * 100).duration(300)}
                >
                  <TouchableOpacity onPress={() => setSelectedRequest(request)}>
                    <Card style={styles.requestCard}>
                      <View style={styles.requestHeader}>
                        <Text style={[styles.studentName, { color: colors.text }]}>
                          {getStudentName(request.studentId)}
                        </Text>
                        <View
                          style={[
                            styles.statusBadge,
                            {
                              backgroundColor:
                                request.status === 'approved'
                                  ? colors.success + '20'
                                  : request.status === 'rejected'
                                  ? colors.error + '20'
                                  : colors.warning + '20',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusText,
                              {
                                color:
                                  request.status === 'approved'
                                    ? colors.success
                                    : request.status === 'rejected'
                                    ? colors.error
                                    : colors.warning,
                              },
                            ]}
                          >
                            {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                          </Text>
                        </View>
                      </View>
                      
                      <View style={styles.dateContainer}>
                        <Calendar size={16} color={colors.grey[500]} />
                        <Text style={[styles.dateText, { color: colors.grey[600] }]}>
                          {formatDate(request.fromDate)} - {formatDate(request.toDate)}
                        </Text>
                      </View>
                      
                      <Text 
                        style={[styles.reasonPreview, { color: colors.grey[700] }]}
                        numberOfLines={1}
                      >
                        {request.reason}
                      </Text>
                      
                      {request.status === 'pending' && (
                        <View style={styles.quickActions}>
                          <TouchableOpacity 
                            style={[styles.actionButton, { backgroundColor: colors.success + '20' }]}
                            onPress={() => handleLeaveAction(request._id, 'approved')}
                          >
                            <CheckCircle size={20} color={colors.success} />
                            <Text style={[styles.actionText, { color: colors.success }]}>
                              Approve
                            </Text>
                          </TouchableOpacity>
                          
                          <TouchableOpacity 
                            style={[styles.actionButton, { backgroundColor: colors.error + '20' }]}
                            onPress={() => handleLeaveAction(request._id, 'rejected')}
                          >
                            <XCircle size={20} color={colors.error} />
                            <Text style={[styles.actionText, { color: colors.error }]}>
                              Reject
                            </Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </Card>
                  </TouchableOpacity>
                </Animated.View>
              ))}
            </ScrollView>
          )}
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
  filterTabs: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  filterTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  requestList: {
    flex: 1,
  },
  requestCard: {
    marginBottom: 12,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  studentName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  dateText: {
    marginLeft: 8,
    fontSize: 14,
  },
  reasonPreview: {
    fontSize: 14,
    marginBottom: 8,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 8,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginLeft: 8,
  },
  actionText: {
    marginLeft: 4,
    fontSize: 14,
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  detailContainer: {
    flex: 1,
  },
  backButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 16,
  },
  detailContent: {
    flex: 1,
  },
  infoRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  infoLabel: {
    width: 80,
    fontWeight: '500',
    fontSize: 14,
  },
  infoValue: {
    flex: 1,
    fontSize: 14,
  },
  reasonContainer: {
    marginTop: 8,
    marginBottom: 16,
  },
  reasonLabel: {
    fontWeight: '500',
    fontSize: 14,
    marginBottom: 8,
  },
  reasonText: {
    fontSize: 16,
    lineHeight: 24,
  },
  documentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginVertical: 16,
  },
  documentText: {
    flex: 1,
    marginLeft: 8,
    fontWeight: '500',
  },
  actionButtons: {
    flexDirection: 'row',
    marginTop: 20,
  },
  remarksContainer: {
    marginTop: 16,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#E5E7EB',
  },
  remarksLabel: {
    fontWeight: '500',
    marginBottom: 8,
  },
  remarksText: {
    lineHeight: 20,
  },
});