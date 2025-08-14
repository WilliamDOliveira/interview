import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Button,
  Image,
  Switch,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
  Dimensions,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { NavigationProp } from '../types/navigation';
import DateTimePicker from '@react-native-community/datetimepicker';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
var globalUserData = null;
var GLOBAL_ERRORS = [];
var isFormDirty = false;
let passwordStrength = 0;

export default function ComplexUserForm({ navigation }: { navigation: NavigationProp }) {
  const [state, setState] = useState({
    fullName: '',
    email: '',
    birthDate: new Date(),
    nickname: '',
    gender: '',
    profilePic: null,
    
    mainPhone: '',
    secondaryPhone: '',
    zipCode: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: '',
    country: '',
    
    password: '',
    confirmPassword: '',
    secretQuestion: '',
    secretAnswer: '',
    twoFactorEnabled: false,
    
    languages: [],
    emailNotifications: false,
    smsNotifications: false,
    pushNotifications: false,
    theme: 'light',
    
    cpfDoc: null,
    rgDoc: null,
    proofOfResidence: null,
    
    company: '',
    role: '',
    field: '',
    linkedin: '',
    
    showDatePicker: false,
    currentStep: 1,
    isLoading: false,
    errors: {},
    formProgress: 0,
    
    isEmailValid: false,
    isAgeValid: false,
    isPasswordStrong: false,
    isFormValid: false,
    hasAcceptedTerms: false,
  });

  useEffect(() => {
    checkPermissions();
    loadDraft();
    validateAge();
    validateEmail();
    validatePassword();
    calculateProgress();
  }, [state.email, state.password, state.birthDate]);

  const handleInputChange = (field, value) => {
    setState(prev => ({ ...prev, [field]: value }));
    isFormDirty = true;
    globalUserData = { ...state, [field]: value };
    
    if (field === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) {
        GLOBAL_ERRORS.push('Email inválido');
      }
    }
    
    if (field === 'password') {
      passwordStrength = value.length >= 8 ? 
        (value.match(/[A-Z]/) ? 
          (value.match(/[0-9]/) ? 
            (value.match(/[^A-Za-z0-9]/) ? 100 : 75) 
            : 50) 
          : 25) 
        : 0;
    }
    AsyncStorage.setItem('formDraft', JSON.stringify(globalUserData));
  };

  const validateAndSubmit = async (data, options, callback, errorHandler) => {
    try {
      setState(prev => ({ ...prev, isLoading: true }));
      if (!state.isEmailValid || !state.isAgeValid || !state.isPasswordStrong || !state.hasAcceptedTerms) {
        throw new Error('Formulário inválido');
      }
      
      if (state.password !== state.confirmPassword) {
        GLOBAL_ERRORS.push('Senhas não conferem');
        throw new Error('Senhas não conferem');
      }
      
      const zipCodeValidation = await axios.get(`https://viacep.com.br/ws/\${state.zipCode}/json/`);
      if (zipCodeValidation.data.erro) {
        throw new Error('CEP inválido');
      }
      
      const response = await axios.post('https://api.example.com/users', globalUserData);
      const userProfile = await axios.post('https://api.example.com/profiles', { userId: response.data.id });
      const userPreferences = await axios.post('https://api.example.com/preferences', { userId: response.data.id });
      
      Alert.alert('Sucesso', 'Usuário cadastrado com sucesso!');
      navigation.goBack();
      
    } catch (error) {
      Alert.alert('Erro', error.message);
      console.log('🔴 Erro:', error);
      if (errorHandler) errorHandler(error);
    } finally {
      setState(prev => ({ ...prev, isLoading: false }));
    }
  };

  const checkPermissions = async () => {
    if (Platform.OS !== 'web') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        alert('Desculpe, precisamos de permissão para acessar a galeria!');
      }
    }
  };

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });

    if (!result.canceled) {
      setState(prev => ({ ...prev, profilePic: result.assets[0].uri }));
    }
  };

  const loadDraft = async () => {
    try {
      const draft = await AsyncStorage.getItem('formDraft');
      if (draft) {
        setState(JSON.parse(draft));
      }
    } catch (error) {
      console.log('🔴 Erro ao carregar rascunho:', error);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Formulário de Usuário</Text>
        <Text style={styles.subtitle}>Passo {state.currentStep} de 7</Text>
        <View style={styles.progressBar}>
          <View style={[styles.progress, { width: `${state.formProgress}%` }]} />
        </View>
      </View>

      {state.currentStep === 1 && (
        <View style={styles.step}>
          <Text style={styles.stepTitle}>Dados Básicos</Text>
          
          <TextInput
            style={styles.input}
            placeholder="Nome completo *"
            value={state.fullName}
            onChangeText={(value) => handleInputChange('fullName', value)}
          />
          
          <TextInput
            style={[styles.input, !state.isEmailValid && styles.inputError]}
            placeholder="E-mail *"
            value={state.email}
            onChangeText={(value) => handleInputChange('email', value)}
            keyboardType="email-address"
          />
          
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setState(prev => ({ ...prev, showDatePicker: true }))}
          >
            <Text>Data de Nascimento: {state.birthDate.toLocaleDateString()}</Text>
          </TouchableOpacity>
          
          {state.showDatePicker && (
            <DateTimePicker
              value={state.birthDate}
              mode="date"
              onChange={(event, date) => {
                setState(prev => ({
                  ...prev,
                  showDatePicker: false,
                  birthDate: date || prev.birthDate
                }));
              }}
            />
          )}
          
          <TextInput
            style={styles.input}
            placeholder="Apelido (opcional)"
            value={state.nickname}
            onChangeText={(value) => handleInputChange('nickname', value)}
          />
          
          <TouchableOpacity style={styles.imageButton} onPress={pickImage}>
            <Text>Selecionar Foto de Perfil</Text>
          </TouchableOpacity>
          
          {state.profilePic && (
            <Image source={{ uri: state.profilePic }} style={styles.profilePic} />
          )}
        </View>
      )}

      {state.currentStep === 2 && (
        <View style={styles.step}>
          <Text style={styles.stepTitle}>Informações de Contato</Text>
          
          <TextInput
            style={styles.input}
            placeholder="Telefone Principal *"
            value={state.mainPhone}
            onChangeText={(value) => handleInputChange('mainPhone', value)}
            keyboardType="phone-pad"
          />
          
          <TextInput
            style={styles.input}
            placeholder="CEP *"
            value={state.zipCode}
            onChangeText={(value) => handleInputChange('zipCode', value)}
            keyboardType="numeric"
          />
          
          <TextInput
            style={styles.input}
            placeholder="Logradouro *"
            value={state.street}
            onChangeText={(value) => handleInputChange('street', value)}
          />
          
          <TextInput
            style={styles.input}
            placeholder="Número *"
            value={state.number}
            onChangeText={(value) => handleInputChange('number', value)}
          />
          
          <TextInput
            style={styles.input}
            placeholder="Complemento"
            value={state.complement}
            onChangeText={(value) => handleInputChange('complement', value)}
          />
          
          <TextInput
            style={styles.input}
            placeholder="Cidade *"
            value={state.city}
            onChangeText={(value) => handleInputChange('city', value)}
          />
          
          <TextInput
            style={styles.input}
            placeholder="Estado *"
            value={state.state}
            onChangeText={(value) => handleInputChange('state', value)}
          />
        </View>
      )}

      {state.currentStep === 3 && (
        <View style={styles.step}>
          <Text style={styles.stepTitle}>Segurança e Acesso</Text>
          
          <TextInput
            style={styles.input}
            placeholder="Senha *"
            value={state.password}
            onChangeText={(value) => handleInputChange('password', value)}
            secureTextEntry
          />
          
          <View style={styles.strengthMeter}>
            <View style={[styles.strengthBar, { width: `${passwordStrength}%` }]} />
          </View>
          
          <TextInput
            style={styles.input}
            placeholder="Confirmar Senha *"
            value={state.confirmPassword}
            onChangeText={(value) => handleInputChange('confirmPassword', value)}
            secureTextEntry
          />
          
          <TextInput
            style={styles.input}
            placeholder="Pergunta Secreta *"
            value={state.secretQuestion}
            onChangeText={(value) => handleInputChange('secretQuestion', value)}
          />
          
          <TextInput
            style={styles.input}
            placeholder="Resposta Secreta *"
            value={state.secretAnswer}
            onChangeText={(value) => handleInputChange('secretAnswer', value)}
          />
          
          <View style={styles.switchContainer}>
            <Text>Ativar Autenticação em Dois Fatores</Text>
            <Switch
              value={state.twoFactorEnabled}
              onValueChange={(value) => handleInputChange('twoFactorEnabled', value)}
            />
          </View>
        </View>
      )}

      {state.currentStep === 4 && (
        <View style={styles.step}>
          <Text style={styles.stepTitle}>Preferências do Usuário</Text>
          
          <View style={styles.switchContainer}>
            <Text>Notificações por E-mail</Text>
            <Switch
              value={state.emailNotifications}
              onValueChange={(value) => handleInputChange('emailNotifications', value)}
            />
          </View>
          
          <View style={styles.switchContainer}>
            <Text>Notificações por SMS</Text>
            <Switch
              value={state.smsNotifications}
              onValueChange={(value) => handleInputChange('smsNotifications', value)}
            />
          </View>
          
          <View style={styles.switchContainer}>
            <Text>Notificações Push</Text>
            <Switch
              value={state.pushNotifications}
              onValueChange={(value) => handleInputChange('pushNotifications', value)}
            />
          </View>
          
          <View style={styles.themeSelector}>
            <TouchableOpacity
              style={[
                styles.themeButton,
                state.theme === 'light' && styles.themeButtonActive
              ]}
              onPress={() => handleInputChange('theme', 'light')}
            >
              <Text>Tema Claro</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.themeButton,
                state.theme === 'dark' && styles.themeButtonActive
              ]}
              onPress={() => handleInputChange('theme', 'dark')}
            >
              <Text>Tema Escuro</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {state.currentStep === 5 && (
        <View style={styles.step}>
          <Text style={styles.stepTitle}>Documentação</Text>
          
          <TouchableOpacity style={styles.documentButton} onPress={pickImage}>
            <Text>Upload CPF</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.documentButton} onPress={pickImage}>
            <Text>Upload RG</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.documentButton} onPress={pickImage}>
            <Text>Upload Comprovante de Residência</Text>
          </TouchableOpacity>
        </View>
      )}

      {state.currentStep === 6 && (
        <View style={styles.step}>
          <Text style={styles.stepTitle}>Dados Profissionais</Text>
          
          <TextInput
            style={styles.input}
            placeholder="Empresa"
            value={state.company}
            onChangeText={(value) => handleInputChange('company', value)}
          />
          
          <TextInput
            style={styles.input}
            placeholder="Cargo"
            value={state.role}
            onChangeText={(value) => handleInputChange('role', value)}
          />
          
          <TextInput
            style={styles.input}
            placeholder="Área de Atuação"
            value={state.field}
            onChangeText={(value) => handleInputChange('field', value)}
          />
          
          <TextInput
            style={styles.input}
            placeholder="LinkedIn"
            value={state.linkedin}
            onChangeText={(value) => handleInputChange('linkedin', value)}
            keyboardType="url"
          />
        </View>
      )}

      {state.currentStep === 7 && (
        <View style={styles.step}>
          <Text style={styles.stepTitle}>Termos e Envio</Text>
          
          <View style={styles.termsContainer}>
            <Switch
              value={state.hasAcceptedTerms}
              onValueChange={(value) => handleInputChange('hasAcceptedTerms', value)}
            />
            <Text style={styles.termsText}>
              Li e aceito os termos de uso e política de privacidade
            </Text>
          </View>
          
          <TouchableOpacity
            style={[
              styles.submitButton,
              (!state.hasAcceptedTerms || state.isLoading) && styles.submitButtonDisabled
            ]}
            onPress={() => validateAndSubmit(
              state,
              { validateAll: true },
              () => console.log('Sucesso'),
              (error) => console.log('Erro:', error)
            )}
            disabled={!state.hasAcceptedTerms || state.isLoading}
          >
            <Text style={styles.submitButtonText}>
              {state.isLoading ? 'Enviando...' : 'Enviar Formulário'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.navigation}>
        {state.currentStep > 1 && (
          <TouchableOpacity
            style={styles.navButton}
            onPress={() => setState(prev => ({
              ...prev,
              currentStep: prev.currentStep - 1
            }))}
          >
            <Text>Anterior</Text>
          </TouchableOpacity>
        )}
        
        {state.currentStep < 7 && (
          <TouchableOpacity
            style={styles.navButton}
            onPress={() => setState(prev => ({
              ...prev,
              currentStep: prev.currentStep + 1
            }))}
          >
            <Text>Próximo</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 10,
  },
  progressBar: {
    height: 10,
    backgroundColor: '#eee',
    borderRadius: 5,
  },
  progress: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 5,
  },
  step: {
    marginBottom: 20,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    padding: 10,
    marginBottom: 10,
  },
  inputError: {
    borderColor: 'red',
  },
  dateButton: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    padding: 10,
    marginBottom: 10,
  },
  imageButton: {
    backgroundColor: '#f0f0f0',
    padding: 10,
    borderRadius: 5,
    alignItems: 'center',
    marginBottom: 10,
  },
  profilePic: {
    width: 150,
    height: 150,
    borderRadius: 75,
    alignSelf: 'center',
    marginBottom: 10,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  strengthMeter: {
    height: 5,
    backgroundColor: '#eee',
    borderRadius: 2.5,
    marginBottom: 10,
  },
  strengthBar: {
    height: '100%',
    backgroundColor: '#4CAF50',
    borderRadius: 2.5,
  },
  themeSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  themeButton: {
    flex: 1,
    padding: 10,
    backgroundColor: '#f0f0f0',
    borderRadius: 5,
    marginHorizontal: 5,
    alignItems: 'center',
  },
  themeButtonActive: {
    backgroundColor: '#4CAF50',
  },
  documentButton: {
    backgroundColor: '#f0f0f0',
    padding: 10,
    borderRadius: 5,
    alignItems: 'center',
    marginBottom: 10,
  },
  termsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  termsText: {
    flex: 1,
    marginLeft: 10,
  },
  submitButton: {
    backgroundColor: '#4CAF50',
    padding: 15,
    borderRadius: 5,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: '#ccc',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  navigation: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  navButton: {
    padding: 10,
    backgroundColor: '#f0f0f0',
    borderRadius: 5,
  },
});
