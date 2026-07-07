// src/core/utils/image.ts

/**
 * 백엔드 정적 업로드 경로와 파일명을 조립하여 최종 웹 URL을 반환합니다.
 */
export const getImageUrl = (fileName: string | null | undefined): string => {
  if (!fileName) return '';
  if (fileName.startsWith('http://') || fileName.startsWith('https://')) return fileName;

  // 1. 파이어베이스 버킷 이름 지정
  const bucketName = "justmarket-front.firebasestorage.app";

  // 2. 한글, 공백, 괄호 등 특수문자 안전 처리를 위한 전체 인코딩
  const encodedPath = encodeURIComponent(fileName);

  // 3. 미디어 조회 규격 조립
  return `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodedPath}?alt=media`;
};


/**
 * File 객체나 string 경로를 받아 안전하게 미리보기용 Blob URL을 생성합니다.
 */
export const createSafePreviewUrl = (file: File | string | null | undefined): string => {
  if (!file) return '';
  if (typeof file === 'string') return getImageUrl(file);
  return URL.createObjectURL(file);
};

/**
 * DB에서 꺼내온 파일 상대 경로를 파이어베이스 스토리지의 완전한 HTTPS 이미지 URL로 변환합니다.
 * @param dbPath - DB에 저장된 파일 상대 경로 (예: "uploads/다운로드.jpg (224×224)")
 * @returns 완성된 파이어베이스 이미지 조회 URL
 */
export const getFirebaseImageUrl = (dbPath: string | null | undefined): string => {
  if (!dbPath || typeof dbPath !== 'string') {
    return '';
  }

  // 1. 파이어베이스 버킷 이름 지정
  const bucketName = "justmarket-front.firebasestorage.app";

  // 2. 한글, 공백, 괄호 등 특수문자 안전 처리를 위한 전체 인코딩
  const encodedPath = encodeURIComponent(dbPath);

  // 3. 미디어 조회 규격 조립
  return `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodedPath}?alt=media`;
};