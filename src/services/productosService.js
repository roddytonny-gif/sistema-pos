import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';

export const getProductos = async () => {
  const snapshot = await getDocs(collection(db, 'productos'));
  return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};