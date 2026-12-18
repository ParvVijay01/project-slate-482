exports.sendTextMessage = async (textString, templateId, number) => {
  try {
    const url = new URL("http://sms.primeclick.in/api/mt/SendSMS");

    url.searchParams.append("user", process.env.SMS_USERNAME);
    url.searchParams.append("password", process.env.SMS_PASSWORD);
    url.searchParams.append("senderid", "CWINFO");
    url.searchParams.append("channel", "Trans");
    url.searchParams.append("DCS", "0");
    url.searchParams.append("flashsms", "0");
    url.searchParams.append("number", number);
    url.searchParams.append("text", textString);
    url.searchParams.append("route", "15");
    url.searchParams.append("DLTTemplateId", templateId);

    // console.log(enquiryOtp);

    const response = await fetch(url.toString());
    const data = await response.json();

    // console.log(data);

    if (data.ErrorCode === "000") {
      return {
        success: true,
        message: "message sent successfully",
        jobId: data.JobId,
        messageId: data.MessageData[0].MessageId,
      };
    } else {
      return {
        success: false,
        message: "unable to send message",
        jobId: null,
        messageId: null,
      };
    }
  } catch (error) {
    return {
      success: false,
      message: "unable to send message",
      jobId: null,
      messageId: null,
    };
  }
};
