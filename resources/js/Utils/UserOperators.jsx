import axios from "axios";
export const fetchShareOperator = async () => {
  try {
    const apiUrl = '/share';
    const response = await axios.get(apiUrl);
    return response.data.auth.operator;
  } catch (e) {
    return {};
  }
};
