import AuthGate from '@/components/auth/AuthGate';
import Journey from '@/components/journey/Journey';
export default function Page(){return <AuthGate><Journey/></AuthGate>;}
