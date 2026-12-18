import { confirmAlert } from "react-confirm-alert";
import "react-confirm-alert/src/react-confirm-alert.css"; // Import css
const AlertSubmitter = (title, message, data, callback) => {
  return new Promise((resolve, reject) => {
    confirmAlert({
      title: title,
      message: message,
      buttons: [
        {
          label: "Yes",
          onClick: async () => {
            try {
              const response = await callback(data);
              // console.log(response);

              resolve(response.data);
            } catch (error) {
              reject(error);
            }
          },
        },
        {
          label: "No",
          onClick: () => alert("Click No"),
        },
      ],
    });
  });
};

export default AlertSubmitter;
