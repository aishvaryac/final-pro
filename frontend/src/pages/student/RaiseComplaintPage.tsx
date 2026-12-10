import { useNavigate } from 'react-router-dom';
import { RaiseComplaintForm } from '../../components/RaiseComplaintForm';
import { useStudentOutlet } from '../../components/StudentLayout';

export function RaiseComplaintPage() {
  const { prependComplaint } = useStudentOutlet();
  const navigate = useNavigate();

  return (
    <RaiseComplaintForm
      onBack={() => navigate('/student/complaints')}
      onCreated={prependComplaint}
    />
  );
}
